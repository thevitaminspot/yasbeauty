import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Shipping & returns",
  description: `Delivery areas, fees, and returns for ${site.name}.`,
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <div className="bg-paper">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <PageHeader
          eyebrow="Policy"
          title="Shipping"
          titleMuted="& returns."
          lede="How we deliver pigments across Abuja, Nigeria, and internationally — and when returns apply."
          align="center"
        />

        <div className="mt-12 space-y-5 text-sm leading-relaxed text-neutral-700">
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>01 · Delivery</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Abuja, nationwide & international
            </h2>
            <p className="mt-3">
              Abuja area fees are calculated at checkout by location. We also
              ship elsewhere in Nigeria and internationally at the rates shown
              during checkout. Timing depends on your zone and courier
              schedules.
            </p>
            <p className="mt-3">
              See current areas in{" "}
              <Link
                href="/checkout"
                className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
              >
                checkout
              </Link>{" "}
              after adding items to your bag.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>02 · Returns</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Hygiene & damaged-in-transit policy
            </h2>
            <p className="mt-3">
              Unopened products in original condition may be eligible for return
              within 7 days of delivery when arranged with us first. Opened
              pigments and aftercare generally cannot be returned for hygiene
              reasons. Damaged-in-transit claims need photos within 48 hours of
              delivery.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>03 · Studio services</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Appointments & rescheduling
            </h2>
            <p className="mt-3">
              Booking requests are not physical shipments. Reschedule or cancel
              by contacting the studio as early as you can.
            </p>
          </section>

          <section className="rounded-3xl bg-paper-2 p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>Need help?</p>
            <p className="mt-2.5 text-neutral-700">
              <a
                href={`mailto:${site.email}`}
                className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
              >
                {site.email}
              </a>{" "}
              · WhatsApp {site.phone}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
