import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you requested could not be found at Yas Beauty Allure.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-16 sm:px-6">
      <div className="w-full max-w-lg text-center">
        <Link
          href="/"
          className="inline-block font-sans text-xs font-semibold uppercase tracking-[0.22em] text-ink transition hover:opacity-65"
        >
          {site.name}
        </Link>

        <div className="mt-10 rounded-3xl border border-line bg-white px-6 py-12 sm:px-10 sm:py-16">
          <p className={ui.eyebrow}>404 · Not found</p>

          <h1 className="mt-5 font-sans text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl">
            Page <span className={ui.titleMuted}>not found.</span>
          </h1>

          <p className="mx-auto mt-3.5 max-w-sm text-sm leading-relaxed text-neutral-600">
            The link may have moved or expired. Return to the studio home,
            reserve a chair, or browse our nano pigments.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/" className={`${ui.btnPrimary} group w-full sm:w-auto`}>
              <span>Return home</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </Link>
            <Link href="/book" className={`${ui.btnSecondary} w-full sm:w-auto`}>
              Book a chair
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-neutral-600">
            <Link
              href="/shop"
              className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Browse shop
            </Link>
            <span className="text-neutral-300" aria-hidden>
              ·
            </span>
            <Link
              href="/services"
              className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Studio services
            </Link>
            <span className="text-neutral-300" aria-hidden>
              ·
            </span>
            <Link
              href="/contact"
              className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Contact studio
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
