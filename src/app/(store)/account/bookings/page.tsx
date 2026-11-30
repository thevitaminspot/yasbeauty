import Link from "next/link";
import { Suspense } from "react";
import { BookingSummaryCard } from "@/components/account/booking-summary-card";
import { PageHeader } from "@/components/page-header";
import {
  accountEmailsFromUser,
  requireAccountUser,
} from "@/lib/account";
import { readBookingsForEmail } from "@/lib/bookings-store";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "My bookings",
  description: "Your Yas Beauty Allure studio booking requests.",
  robots: { index: false, follow: false },
};

async function BookingsBody() {
  const user = await requireAccountUser("/account/bookings");
  const emails = accountEmailsFromUser(user);

  const seen = new Set<string>();
  const bookings = (
    await Promise.all(emails.map((email) => readBookingsForEmail(email)))
  )
    .flat()
    .filter((booking) => {
      if (seen.has(booking.id)) return false;
      seen.add(booking.id);
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          eyebrow="Account"
          title="My bookings"
          titleMuted={
            bookings.length > 0 ? `(${bookings.length})` : undefined
          }
          lede="Each studio request is listed separately. Open one for schedule, deposit, and confirmation status."
        />
        <Link href="/account/orders" className={ui.btnGhost}>
          View shop orders →
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-paper-2 p-8 text-center sm:p-12">
          <p className="font-sans text-lg font-semibold text-ink">
            No bookings yet
          </p>
          <p className="mt-2 text-sm text-muted">
            Reserve a chair for nano brows, lip blush, eyeliner, or artist
            training.
          </p>
          <Link href="/book" className={`${ui.btnPrimary} group mt-6`}>
            <span>Book a chair</span>
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          {bookings.map((booking) => (
            <BookingSummaryCard key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </>
  );
}

export default function AccountBookingsPage() {
  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-10 w-48 animate-pulse rounded-full bg-paper-2" />
              <div className="h-40 animate-pulse rounded-2xl bg-paper-2" />
            </div>
          }
        >
          <BookingsBody />
        </Suspense>
      </div>
    </div>
  );
}
