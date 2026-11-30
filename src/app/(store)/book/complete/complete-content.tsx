"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { formatNaira } from "@/lib/format";
import { ui } from "@/lib/ui";

type VerifyState =
  | { status: "loading" }
  | { status: "success"; reference: string; amount: number; bookingId?: string }
  | { status: "failed"; message: string };

export function BookCompleteContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference")?.trim() || null;
  const [result, setResult] = useState<{
    reference: string;
    state: VerifyState;
  } | null>(null);

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;

    async function verify(ref: string) {
      try {
        const res = await fetch(
          `/api/paystack/verify?reference=${encodeURIComponent(ref)}`,
        );
        const data = (await res.json()) as {
          status?: string;
          reference?: string;
          amount?: number;
          bookingId?: string;
          kind?: string;
          error?: string;
        };

        if (cancelled) return;

        if (!res.ok || data.status !== "success") {
          setResult({
            reference: ref,
            state: {
              status: "failed",
              message: data.error ?? "Deposit was not completed.",
            },
          });
          return;
        }

        setResult({
          reference: ref,
          state: {
            status: "success",
            reference: data.reference ?? ref,
            amount: data.amount ?? 0,
            bookingId: data.bookingId,
          },
        });
      } catch {
        if (cancelled) return;
        setResult({
          reference: ref,
          state: {
            status: "failed",
            message: "Could not verify deposit. Please try again or contact us.",
          },
        });
      }
    }

    void verify(reference);
    return () => {
      cancelled = true;
    };
  }, [reference]);

  const state: VerifyState = !reference
    ? { status: "failed", message: "Missing payment reference." }
    : result?.reference === reference
      ? result.state
      : { status: "loading" };

  if (state.status === "loading") {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
          <Spinner className="mx-auto h-8 w-8 text-ink" label="Verifying" />
          <p className={`${ui.eyebrowPlain} mt-6`}>Confirming deposit</p>
          <p className="mt-2 text-sm text-neutral-600">
            Checking your deposit payment with Paystack…
          </p>
        </div>
      </div>
    );
  }

  if (state.status === "failed") {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
          <p className={ui.eyebrow}>Booking Deposit</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink">
            Deposit issue
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {state.message}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" className={ui.btnPrimary}>
              Back to booking
            </Link>
            <Link href="/contact" className={ui.btnSecondary}>
              Contact us
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.pageShellNarrow}>
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
        <div
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-ink text-paper"
          aria-hidden
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="M5 13l4 4L19 7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p className={`${ui.eyebrow} mt-6`}>Studio Receipt</p>
        <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
          Deposit received
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">
          {state.amount > 0
            ? `${formatNaira(state.amount / 100)} paid — we’ll confirm your chair shortly.`
            : "We’ll confirm your chair shortly."}
        </p>

        <div className="mt-6 rounded-2xl bg-paper-2 px-4 py-3.5 text-xs">
          <span className="text-muted">Payment reference</span>
          <p className="mt-1 break-all font-mono font-medium text-ink">
            {state.reference}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {state.bookingId ? (
            <Link
              href={`/account/bookings/${encodeURIComponent(state.bookingId)}`}
              className={`${ui.btnPrimary} group`}
            >
              <span>View booking</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </Link>
          ) : (
            <Link
              href="/account/bookings"
              className={`${ui.btnPrimary} group`}
            >
              <span>My bookings</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </Link>
          )}
          <Link href="/" className={ui.btnSecondary}>
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
