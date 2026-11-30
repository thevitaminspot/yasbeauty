"use client";

import Link from "next/link";
import { useEffect } from "react";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

type ErrorWithDigest = Error & { digest?: string };

export default function AppError({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error as ErrorWithDigest).digest
      : undefined;

  function handleRetry() {
    if (typeof retry === "function") {
      retry();
      return;
    }
    if (typeof reset === "function") {
      reset();
      return;
    }
    window.location.reload();
  }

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
          <p className={ui.eyebrow}>Temporary issue</p>

          <h1 className="mt-5 font-sans text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl">
            Something <span className={ui.titleMuted}>went wrong.</span>
          </h1>

          <p className="mx-auto mt-3.5 max-w-sm text-sm leading-relaxed text-neutral-600">
            We hit a brief snag loading this page. Try again, or head back to
            the studio home while things settle.
          </p>

          {digest ? (
            <p className="mt-4 font-mono text-[11px] text-muted">
              Reference · {digest}
            </p>
          ) : null}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleRetry}
              className={`${ui.btnPrimary} group w-full sm:w-auto`}
            >
              <span>Try again</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                ↻
              </span>
            </button>
            <Link href="/" className={`${ui.btnSecondary} w-full sm:w-auto`}>
              Return home
            </Link>
          </div>

          <div className="mt-6">
            <Link
              href="/contact"
              className="text-xs font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              Need help? Contact the studio
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
