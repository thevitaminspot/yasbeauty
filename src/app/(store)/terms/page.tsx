import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Terms",
  description: `Terms of use for shopping and booking with ${site.name}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="bg-paper">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <PageHeader
          eyebrow="Policy"
          title="Terms"
          titleMuted="of use."
          lede="Using the Yas Beauty Allure shop and studio booking tools."
          align="center"
        />

        <div className="mt-12 space-y-5 text-sm leading-relaxed text-neutral-700">
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>01 · Professional use</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Intended for trained artists
            </h2>
            <p className="mt-3">
              Pigments and related products are sold for professional PMU use.
              By ordering, you confirm you understand and accept that intended
              use.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>02 · Orders & payment</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Pricing & Paystack confirmation
            </h2>
            <p className="mt-3">
              Prices are in Nigerian Naira. Orders are confirmed after
              successful Paystack payment. We may cancel or refund if an item
              cannot be fulfilled.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>03 · Bookings</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Studio confirmation
            </h2>
            <p className="mt-3">
              Studio requests are not confirmed appointments until we accept
              them. Preferred dates and times may change based on availability.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>04 · Liability</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Product guidance
            </h2>
            <p className="mt-3">
              Follow product usage and caution guidance. We are not responsible
              for results from improper professional technique or use outside
              labelled instructions.
            </p>
          </section>

          <section className="rounded-3xl bg-paper-2 p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>Contact</p>
            <p className="mt-2.5 text-neutral-700">
              <a
                href={`mailto:${site.email}`}
                className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
              >
                {site.email}
              </a>{" "}
              · {site.phone}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
