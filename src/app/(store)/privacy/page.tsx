import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { CONSENT_COOKIE } from "@/lib/cookie-consent";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Privacy & cookies",
  description: `How ${site.name} uses cookies, local storage, and third-party services.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="bg-paper">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <PageHeader
          eyebrow="Policy"
          title="Privacy"
          titleMuted="& cookies."
          lede="What we store in your browser and which partners may set cookies when you shop or book."
          align="center"
        />

        <div className="mt-12 space-y-5 text-sm leading-relaxed text-neutral-700">
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>01 · Collection</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              What we collect
            </h2>
            <p className="mt-3">
              Account details (name, email) when you sign in; order and booking
              details (contact, delivery address, preferred appointment time);
              and messages you send through the contact form.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>02 · Usage</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              How we use it
            </h2>
            <p className="mt-3">
              To process payments, fulfill orders, confirm studio bookings, and
              reply to your questions. Payment is handled by Paystack — we do
              not store full card numbers on our servers.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>03 · Essential storage</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Cookies & local storage
            </h2>
            <p className="mt-3">
              Needed for the site to work. We do not ask for consent before
              using them.
            </p>
            <ul className="mt-4 space-y-2.5 pl-4">
              <li className="list-disc">
                <strong className="font-semibold text-ink">Shopping bag</strong>{" "}
                — product lines are saved in your browser (local storage) so
                your bag stays while you browse.
              </li>
              <li className="list-disc">
                <strong className="font-semibold text-ink">
                  Sign-in (Clerk)
                </strong>{" "}
                — if you create an account or sign in, Clerk sets cookies to
                keep you logged in and secure your session.
              </li>
              <li className="list-disc">
                <strong className="font-semibold text-ink">Cookie choice</strong>{" "}
                — we remember whether you accepted analytics in a first-party
                cookie named{" "}
                <code className="rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">
                  {CONSENT_COOKIE}
                </code>
                .
              </li>
              <li className="list-disc">
                <strong className="font-semibold text-ink">
                  Payments (Paystack)
                </strong>{" "}
                — when you pay, Paystack may use cookies or similar tech on
                their checkout pages.
              </li>
            </ul>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>04 · Analytics (optional)</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Anonymous visit analytics
            </h2>
            <p className="mt-3">
              If you choose{" "}
              <strong className="font-semibold text-ink">Accept all</strong> on
              the cookie banner, we load Vercel Web Analytics for anonymous
              visit data (pages viewed, referrers, device type).{" "}
              <strong className="font-semibold text-ink">Essential only</strong>{" "}
              skips that script.
            </p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>05 · Processors & choices</p>
            <h2 className="mt-2 font-sans text-lg font-semibold tracking-[-0.015em] text-ink">
              Sharing & your controls
            </h2>
            <p className="mt-3">
              We share data with processors needed to run the shop: Clerk
              (authentication), Paystack (payments), Neon (database), Resend
              (transactional email), and Cloudinary (product images when
              uploaded). We do not sell your personal information.
            </p>
            <p className="mt-3">
              Clear site data or delete cookies for this site and the banner
              will appear again. Contact us to update or delete account-related
              data where we can.
            </p>
          </section>

          <section className="rounded-3xl bg-paper-2 p-6 sm:p-8">
            <p className={ui.eyebrowPlain}>Privacy questions</p>
            <p className="mt-2.5 text-neutral-700">
              Reach us at{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
              >
                {site.email}
              </a>{" "}
              or WhatsApp {site.phone}. You can also use our{" "}
              <Link
                href="/contact"
                className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition hover:decoration-ink"
              >
                contact form
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
