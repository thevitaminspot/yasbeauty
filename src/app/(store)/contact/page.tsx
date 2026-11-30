import { ContactChannelGrid } from "@/components/contact-icons";
import { ContactForm } from "@/components/contact/contact-form";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Contact",
  description:
    "WhatsApp, Instagram, or send a note to Yas Beauty Allure in Abuja.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="bg-paper">
      <div
        className={`${ui.pageShell} grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)] lg:gap-14`}
      >
        <div className="min-w-0">
          <PageHeader
            eyebrow="Contact"
            title="Write,"
            titleMuted="or message."
            lede="Orders, wholesale kits, or a studio visit. Send a note — or reach us on WhatsApp if you need us today."
          />

          <div className="mt-10 rounded-3xl bg-paper-2 p-5 sm:p-7">
            <p className={ui.eyebrowPlain}>Direct channels</p>
            <ContactChannelGrid tone="onLight" includeCall className="mt-4" />
          </div>

          <div className="mt-5 rounded-3xl bg-paper-2 p-6 sm:p-7">
            <p className={ui.eyebrowPlain}>Abuja studio</p>
            <p className="mt-2.5 font-sans text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl">
              {site.address.full}
            </p>
            <p className="mt-1.5 text-sm text-muted">
              Private appointments &amp; local pickup by confirmation.
            </p>
            <a
              href={site.address.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
            >
              <span>Open in Google Maps</span>
              <span aria-hidden>↗</span>
            </a>
          </div>
        </div>

        <ContactForm />
      </div>
    </div>
  );
}
