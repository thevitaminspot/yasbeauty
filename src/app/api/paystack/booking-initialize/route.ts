import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { accountEmailsFromUser, emailMatchesAccount } from "@/lib/account";
import { isAuthEnabled } from "@/lib/auth-config";
import { assertSameOriginJson, verifyBookingToken } from "@/lib/booking-token";
import {
  getBookingById,
  isBookingPaid,
  setBookingDepositReference,
} from "@/lib/bookings-store";
import {
  getSiteUrl,
  isPaystackConfigured,
  isSafePaystackUrl,
  paystackRequest,
  type PaystackInitializeResponse,
} from "@/lib/paystack";
import { enforceRateLimitAsync } from "@/lib/rate-limit";
import { isStoreAdmin } from "@/lib/store-admin";

async function canInitializeBooking(
  bookingId: string,
  bookingEmail: string,
  token: string | undefined,
): Promise<boolean> {
  if (verifyBookingToken(bookingId, token)) {
    return true;
  }

  try {
    if (await isStoreAdmin()) {
      return true;
    }
  } catch {
    // Fall through to signed-in owner check
  }

  if (isAuthEnabled()) {
    try {
      const { currentUser } = await import("@clerk/nextjs/server");
      const user = await currentUser();
      if (user) {
        const emails = accountEmailsFromUser(user);
        if (emailMatchesAccount(bookingEmail, emails)) {
          return true;
        }
      }
    } catch {
      return false;
    }
  }

  return false;
}

export async function POST(request: Request) {
  const limited = await enforceRateLimitAsync(request, "checkout");
  if (limited) return limited;

  const csrfError = assertSameOriginJson(request);
  if (csrfError) {
    return NextResponse.json({ error: csrfError }, { status: 403 });
  }

  if (!isPaystackConfigured()) {
    return NextResponse.json(
      {
        error:
          "Online deposits aren’t available right now. Please try again later.",
      },
      { status: 503 },
    );
  }

  let body: { bookingId?: string; bookingToken?: string };
  try {
    body = (await request.json()) as {
      bookingId?: string;
      bookingToken?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const bookingId =
    typeof body.bookingId === "string" ? body.bookingId.trim() : "";
  const bookingToken =
    typeof body.bookingToken === "string"
      ? body.bookingToken.trim() || undefined
      : undefined;

  if (!bookingId) {
    return NextResponse.json({ error: "Missing booking." }, { status: 400 });
  }

  const booking = await getBookingById(bookingId);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const authorized = await canInitializeBooking(
    booking.id,
    booking.email,
    bookingToken,
  );
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  // Reject already-paid bookings, but allow unpaid bookings even if
  // previously auto-cancelled so clients can retry payment from My bookings.
  if (isBookingPaid(booking)) {
    return NextResponse.json(
      { error: "Deposit already paid for this booking." },
      { status: 400 },
    );
  }
  if (booking.depositAmount < 10000) {
    return NextResponse.json(
      { error: "This booking has no deposit due." },
      { status: 400 },
    );
  }
  if (!booking.email.trim()) {
    return NextResponse.json(
      { error: "Email is required to pay the deposit." },
      { status: 400 },
    );
  }

  // Always issue a fresh reference per attempt so retries after cancel succeed
  const reference = `YBA-BK-${Date.now()}-${randomBytes(6).toString("hex")}`;
  await setBookingDepositReference(booking.id, reference);

  try {
    const result = await paystackRequest<PaystackInitializeResponse>(
      "/transaction/initialize",
      {
        method: "POST",
        body: JSON.stringify({
          email: booking.email,
          amount: booking.depositAmount,
          currency: "NGN",
          reference,
          callback_url: `${getSiteUrl()}/book/complete?reference=${encodeURIComponent(reference)}`,
          metadata: {
            kind: "booking_deposit",
            booking_id: booking.id,
            service_name: booking.serviceName,
            customer_name: booking.name,
            customer_phone: booking.phone,
            preferred_date: booking.preferredDate,
            preferred_time: booking.preferredTime,
          },
        }),
      },
    );

    if (
      !result.status ||
      !result.data?.authorization_url ||
      !isSafePaystackUrl(result.data.authorization_url)
    ) {
      return NextResponse.json(
        { error: "Could not start deposit payment. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        authorizationUrl: result.data.authorization_url,
        accessCode: result.data.access_code,
        reference: result.data.reference,
        amount: booking.depositAmount,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[paystack] booking-initialize failed:", error);
    return NextResponse.json(
      { error: "Deposit initialization failed. Please try again." },
      { status: 502 },
    );
  }
}
