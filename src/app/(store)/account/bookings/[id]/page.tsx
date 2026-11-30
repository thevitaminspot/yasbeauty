import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PayBookingDepositButton } from "@/components/account/pay-booking-deposit-button";
import {
  StatusPill,
  bookingTone,
} from "@/components/account/status-pill";
import { PageHeader } from "@/components/page-header";
import {
  accountEmailsFromUser,
  bookingStatusLabel,
  emailMatchesAccount,
  formatAccountDate,
  formatPreferredSlot,
  requireAccountUser,
} from "@/lib/account";
import { getBookingById, isBookingPaid } from "@/lib/bookings-store";
import { formatNaira } from "@/lib/format";
import { ui } from "@/lib/ui";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return {
    title: `Booking ${decodeURIComponent(id)}`,
    description: "Booking details from Yas Beauty Allure.",
    robots: { index: false, follow: false },
  };
}

async function BookingDetailBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: idParam } = await params;
  const id = decodeURIComponent(idParam);
  const user = await requireAccountUser(
    `/account/bookings/${encodeURIComponent(id)}`,
  );
  const emails = accountEmailsFromUser(user);

  const booking = await getBookingById(id);
  if (!booking || !emailMatchesAccount(booking.email, emails)) {
    notFound();
  }

  const paid = isBookingPaid(booking);
  const depositNaira = booking.depositAmount / 100;

  return (
    <>
      <Link
        href="/account/bookings"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
      >
        ← All bookings
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:mt-8">
        <PageHeader
          eyebrow="Studio Booking"
          title={booking.serviceName}
          lede={
            paid
              ? `Requested ${formatAccountDate(booking.createdAt, true)}`
              : `Saved ${formatAccountDate(booking.createdAt, true)} · Deposit unpaid`
          }
        />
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
      </div>

      {!paid ? (
        <section className="mt-6 rounded-3xl border border-amber-700/20 bg-amber-50/70 p-6 sm:p-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-amber-900">
            Deposit required
          </p>
          <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
            Not sent to the studio yet
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700">
            Unpaid bookings are cancelled automatically and are not sent to the
            studio until the booking fee is paid. Pay your deposit below to
            submit this booking for confirmation.
          </p>
          {depositNaira > 0 ? (
            <PayBookingDepositButton
              bookingId={booking.id}
              depositNaira={depositNaira}
              className="mt-5"
            />
          ) : null}
        </section>
      ) : null}

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-paper-2 p-6 sm:p-8">
          <h2 className={ui.eyebrowPlain}>Appointment</h2>
          <p className="mt-4 font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
            {formatPreferredSlot(booking.preferredDate, booking.preferredTime)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            {paid
              ? "Preferred slot — we’ll confirm availability by email or phone."
              : "Preferred slot — not sent to the studio until your deposit is paid."}
          </p>

          {booking.depositAmount > 0 ? (
            <div className="mt-6 rounded-2xl bg-white p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Deposit</span>
                <span className="font-semibold tabular-nums text-ink">
                  {formatNaira(depositNaira)} · {paid ? "Paid" : "Unpaid"}
                </span>
              </div>
              {booking.depositReference && paid ? (
                <p className="mt-2 break-all font-mono text-xs text-muted">
                  Ref · {booking.depositReference}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl bg-paper-2 p-6 sm:p-8">
          <h2 className={ui.eyebrowPlain}>Contact</h2>
          <dl className="mt-4 divide-y divide-line text-sm">
            <div className="py-3 first:pt-0">
              <dt className="text-xs font-medium text-muted">Name</dt>
              <dd className="mt-1 font-semibold text-ink">{booking.name}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-medium text-muted">Email</dt>
              <dd className="mt-1 break-all text-ink">{booking.email}</dd>
            </div>
            <div className="py-3 last:pb-0">
              <dt className="text-xs font-medium text-muted">Phone</dt>
              <dd className="mt-1 text-ink">{booking.phone}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-white p-6 sm:p-8">
        <h2 className={ui.eyebrowPlain}>Notes</h2>
        <p className="mt-3 text-sm leading-relaxed text-neutral-700">
          {booking.notes?.trim()
            ? booking.notes
            : "No notes were added with this request."}
        </p>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href="/book"
          className={paid ? `${ui.btnPrimary} group` : ui.btnSecondary}
        >
          <span>{paid ? "Book again" : "Start a new booking"}</span>
          {paid ? (
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          ) : null}
        </Link>
        <Link href="/account/bookings" className={ui.btnSecondary}>
          Back to bookings
        </Link>
      </div>
    </>
  );
}

export default function AccountBookingDetailPage({ params }: PageProps) {
  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-9 w-32 animate-pulse rounded-full bg-paper-2" />
              <div className="h-52 animate-pulse rounded-3xl bg-paper-2" />
            </div>
          }
        >
          <BookingDetailBody params={params} />
        </Suspense>
      </div>
    </div>
  );
}
