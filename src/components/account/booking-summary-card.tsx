import Link from "next/link";
import { PayBookingDepositButton } from "@/components/account/pay-booking-deposit-button";
import {
  StatusPill,
  bookingTone,
} from "@/components/account/status-pill";
import {
  bookingStatusLabel,
  formatAccountDate,
  formatPreferredSlot,
} from "@/lib/account";
import type { BookingRequest } from "@/lib/bookings-store";
import { formatNaira } from "@/lib/format";
import { ui } from "@/lib/ui";

export function BookingSummaryCard({ booking }: { booking: BookingRequest }) {
  const paid = booking.depositPaid === true;
  const depositNaira = booking.depositAmount / 100;

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white transition-colors duration-200 hover:border-neutral-300">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-paper-2/60 px-5 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {paid ? (
              <StatusPill
                label={bookingStatusLabel(booking.status)}
                tone={bookingTone(booking.status)}
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/20 bg-amber-50 px-3 py-1 text-[11px] font-medium tracking-[-0.005em] text-amber-900">
                <span
                  className="size-1.5 rounded-full bg-amber-600"
                  aria-hidden
                />
                Unpaid · Cancelled
              </span>
            )}
            <span className="text-xs text-muted">
              {paid ? "Requested" : "Saved"}{" "}
              {formatAccountDate(booking.createdAt)}
            </span>
          </div>
          <h2 className="font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
            {booking.serviceName}
          </h2>
        </div>

        <p className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-ink">
          {formatPreferredSlot(booking.preferredDate, booking.preferredTime)}
        </p>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
        <div className="max-w-md space-y-1 text-sm text-neutral-600">
          {booking.depositAmount > 0 ? (
            <p className="text-xs font-medium text-ink tabular-nums">
              Deposit {formatNaira(depositNaira)} ·{" "}
              <span className={paid ? "text-muted" : "text-amber-900"}>
                {paid ? "Paid" : "Unpaid"}
              </span>
            </p>
          ) : null}
          {!paid ? (
            <p className="text-xs font-medium text-amber-900/90">
              Not sent to studio — deposit unpaid
            </p>
          ) : null}
          <p className="text-sm text-muted">
            {booking.notes
              ? booking.notes
              : "No notes added with this request."}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-2.5">
          {!paid && depositNaira > 0 ? (
            <PayBookingDepositButton
              bookingId={booking.id}
              depositNaira={depositNaira}
              compact
            />
          ) : null}
          <Link
            href={`/account/bookings/${encodeURIComponent(booking.id)}`}
            className={`${ui.btnSecondary} !min-h-10 shrink-0 !px-5 !py-2 text-xs`}
          >
            View booking →
          </Link>
        </div>
      </div>
    </article>
  );
}
