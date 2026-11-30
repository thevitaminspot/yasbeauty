"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { accountEmailsFromUser, emailMatchesAccount } from "@/lib/account";
import { isAuthEnabled } from "@/lib/auth-config";
import {
  getCachedAvailability,
  isDateBookable,
  readAvailability,
} from "@/lib/availability-store";
import { bookingDepositNaira, isTrainingService } from "@/lib/booking-deposit";
import {
  isValidEmail,
  signBookingToken,
  verifyBookingToken,
} from "@/lib/booking-token";
import {
  appendBooking,
  cancelUnpaidBooking,
  getBookingById,
  isBookingPaid,
} from "@/lib/bookings-store";
import { nairaToKobo } from "@/lib/paystack";
import { enforceRateLimitFromHeadersAsync } from "@/lib/rate-limit";
import { getServiceBySlug } from "@/lib/studio-services";
import { readTrainingSettings } from "@/lib/training-store";
import { cohortLabel } from "@/lib/training-types";

export async function createBookingRequest(input: {
  serviceSlug: string;
  name: string;
  email: string;
  phone: string;
  preferredDate?: string;
  preferredTime?: string;
  /** Training only — cohort id, or omit when mode is TBA */
  cohortId?: string;
  notes?: string;
}) {
  const rate = await enforceRateLimitFromHeadersAsync(await headers(), "booking");
  if (!rate.ok) return { error: rate.error };

  const serviceSlug =
    typeof input.serviceSlug === "string" ? input.serviceSlug.trim() : "";
  const service = await getServiceBySlug(serviceSlug);
  if (!service) {
    return { error: "That service isn’t available." };
  }

  const name =
    typeof input.name === "string" ? input.name.trim().slice(0, 120) : "";
  const phone =
    typeof input.phone === "string" ? input.phone.trim().slice(0, 40) : "";
  const email =
    typeof input.email === "string" ? input.email.trim().slice(0, 254) : "";
  const notes =
    typeof input.notes === "string" ? input.notes.trim().slice(0, 1500) : "";

  if (name.length < 2) return { error: "Enter your full name." };
  if (phone.length < 7) return { error: "Enter a valid phone number." };
  if (!isValidEmail(email)) {
    return { error: "Enter a valid email address to pay your deposit." };
  }

  let preferredDate = "";
  let preferredTime = "";

  if (isTrainingService(service)) {
    const training = await readTrainingSettings();
    if (training.mode === "tba") {
      preferredDate = "Will be announced";
      preferredTime = "Next cohort";
    } else {
      const cohortId =
        typeof input.cohortId === "string" ? input.cohortId.trim() : "";
      const cohort = training.cohorts.find((c) => c.id === cohortId);
      if (!cohort) {
        return { error: "Choose a training cohort." };
      }
      preferredDate = cohortLabel(cohort);
      preferredTime = "Cohort";
    }
  } else {
    preferredDate =
      typeof input.preferredDate === "string" ? input.preferredDate.trim() : "";
    preferredTime =
      typeof input.preferredTime === "string" ? input.preferredTime.trim() : "";

    if (!preferredDate) return { error: "Choose a preferred date." };
    if (!preferredTime) return { error: "Choose a preferred time." };

    const bookable = await isDateBookable(preferredDate);
    if (!bookable.ok) return { error: bookable.error };

    const availability = await readAvailability();
    if (
      !availability.slots.some(
        (slot) => slot.id === preferredTime || slot.label === preferredTime,
      )
    ) {
      return { error: "Choose a preferred time from the list." };
    }

    preferredTime =
      availability.slots.find((slot) => slot.id === preferredTime)?.label ??
      preferredTime;
  }

  const depositNaira = bookingDepositNaira(service);

  const booking = await appendBooking({
    serviceId: service.id,
    serviceName: service.name,
    name,
    phone,
    email,
    preferredDate,
    preferredTime,
    notes,
    depositAmount: nairaToKobo(depositNaira),
    depositReference: null,
  });

  return {
    ok: true as const,
    booking,
    bookingToken: signBookingToken(booking.id),
    depositNaira,
  };
}

export async function listPreferredSlots(date: string) {
  const bookable = await isDateBookable(date);
  if (!bookable.ok) {
    return {
      ok: false as const,
      error: bookable.error,
      slots: [] as { id: string; label: string }[],
    };
  }

  const availability = await getCachedAvailability();
  return { ok: true as const, slots: availability.slots, error: "" };
}

export async function cancelUnpaidBookingRequest(input: {
  bookingId: string;
  bookingToken?: string;
}) {
  const rate = await enforceRateLimitFromHeadersAsync(await headers(), "booking");
  if (!rate.ok) return { ok: false as const, error: rate.error };

  const bookingId =
    typeof input?.bookingId === "string" ? input.bookingId.trim() : "";
  const bookingToken =
    typeof input?.bookingToken === "string"
      ? input.bookingToken.trim() || undefined
      : undefined;

  if (!bookingId) {
    return { ok: false as const, error: "Missing booking." };
  }

  const booking = await getBookingById(bookingId);
  if (!booking) {
    return { ok: false as const, error: "Booking not found." };
  }

  let authorized = verifyBookingToken(booking.id, bookingToken);

  if (!authorized && isAuthEnabled()) {
    try {
      const { currentUser } = await import("@clerk/nextjs/server");
      const user = await currentUser();
      if (user) {
        const emails = accountEmailsFromUser(user);
        if (emailMatchesAccount(booking.email, emails)) {
          authorized = true;
        }
      }
    } catch {
      authorized = false;
    }
  }

  if (!authorized) {
    return { ok: false as const, error: "Unauthorized." };
  }

  if (isBookingPaid(booking)) {
    return {
      ok: false as const,
      error: "Deposit has already been paid for this booking.",
    };
  }

  const cancelled = await cancelUnpaidBooking(booking.id);
  if (!cancelled) {
    return {
      ok: false as const,
      error: "Booking could not be cancelled.",
    };
  }

  revalidatePath("/account/bookings");
  revalidatePath(`/account/bookings/${encodeURIComponent(booking.id)}`);

  return { ok: true as const, booking: cancelled };
}
