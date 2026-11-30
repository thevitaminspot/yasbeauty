import Link from "next/link";
import { Suspense } from "react";
import { BookPanel } from "@/app/(store)/book/book-panel";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Book Appointment",
  description:
    "Book nano brows, lip blush, permanent eyeliner, consultation, or training at Yas Beauty Allure Abuja.",
  alternates: { canonical: "/book" },
};

type Props = {
  searchParams: Promise<{ service?: string }>;
};

async function BookFormLoader({ searchParams }: Props) {
  const { service: initialServiceSlug } = await searchParams;
  return <BookPanel initialServiceSlug={initialServiceSlug} />;
}

export default function BookPage(props: Props) {
  return (
    <div className="bg-paper">
      <div
        className={`${ui.pageShell} grid min-w-0 items-start gap-8 overflow-x-hidden lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-12`}
      >
        <aside className="min-w-0 rounded-3xl bg-paper-2 p-6 sm:p-8 lg:sticky lg:top-24">
          <p className={ui.eyebrow}>Abuja PMU Studio</p>
          <h1 className={`${ui.pageTitle} mt-4`}>
            Reserve <span className={ui.titleMuted}>your chair.</span>
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-neutral-600">
            Pick a service, choose a preferred time or training cohort, then pay
            the deposit to hold your request.
          </p>

          <dl className="mt-8 space-y-5 border-t border-line pt-6 text-sm">
            <div>
              <dt className={ui.eyebrowPlain}>Deposit policy</dt>
              <dd className="mt-2 font-medium text-ink">
                ₦15,000 procedures · ₦250,000 training
              </dd>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Deducted from your final service fee. Balance is settled at the
                studio.
              </p>
            </div>
            <div>
              <dt className={ui.eyebrowPlain}>Scheduling</dt>
              <dd className="mt-2 text-neutral-700">
                Procedures use a preferred date and time window. Training books
                by cohort intake month.
              </dd>
            </div>
            <div>
              <dt className={ui.eyebrowPlain}>Studio location</dt>
              <dd className="mt-2 font-medium text-ink">{site.address.full}</dd>
              <a
                href={site.address.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
              >
                <span>Get directions</span>
                <span aria-hidden>↗</span>
              </a>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-6 text-xs font-medium text-neutral-600">
            <Link
              href="/services"
              className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              View service menu
            </Link>
            <span className="text-neutral-300" aria-hidden>
              ·
            </span>
            <a
              href={`mailto:${site.email}`}
              className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Email studio
            </a>
          </div>
        </aside>

        <div className="min-w-0 max-w-full">
          <Suspense
            fallback={
              <div className="min-h-[460px] animate-pulse rounded-3xl border border-line bg-paper-2" />
            }
          >
            <BookFormLoader searchParams={props.searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
