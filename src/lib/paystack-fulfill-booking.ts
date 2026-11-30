import "server-only";
import {
  getBookingByDepositReference,
  getBookingById,
  isBookingPaid,
  markBookingDepositPaid,
} from "@/lib/bookings-store";
import { sendBookingEmails } from "@/lib/mail";

export async function fulfillBookingDeposit(input: {
  reference: string;
  amount: number;
  currency?: string;
  metadata?: Record<string, unknown> | null;
}): Promise<{ ok: boolean; bookingId?: string; reason?: string }> {
  const meta = input.metadata ?? {};
  const bookingId = String(meta.booking_id ?? "").trim();

  let booking = await getBookingByDepositReference(input.reference);
  if (!booking && bookingId) {
    booking = await getBookingById(bookingId);
  }
  if (!booking) {
    return { ok: false, reason: "Booking not found." };
  }

  // Transitions depositPaid: false -> true and resets status to "pending"
  // (including bookings previously auto-cancelled on an aborted Paystack attempt).
  const result = await markBookingDepositPaid({
    bookingId: booking.id,
    reference: input.reference,
    amount: input.amount,
    currency: input.currency ?? "NGN",
  });

  if (!result.ok || !result.booking || !isBookingPaid(result.booking)) {
    console.warn(
      "[paystack] booking deposit rejected:",
      booking.id,
      result.reason,
    );
    return {
      ok: false,
      bookingId: booking.id,
      reason: result.reason ?? "Deposit verification failed.",
    };
  }

  if (result.transitioned === true) {
    try {
      await sendBookingEmails(result.booking);
    } catch (err) {
      console.error("[mail] booking notify failed:", err);
    }
  }

  return { ok: true, bookingId: result.booking.id };
}
