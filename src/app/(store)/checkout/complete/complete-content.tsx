"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { formatNaira } from "@/lib/format";
import { useCart } from "@/context/cart-context";
import { ui } from "@/lib/ui";

type VerifyState =
  | { status: "loading"; hint: string }
  | { status: "pending"; reference: string; message: string }
  | {
      status: "success";
      reference: string;
      trackingToken?: string;
      amount: number;
    }
  | { status: "failed"; message: string; reference?: string };

const PENDING_POLL_MS = 2500;
const MAX_POLLS = 8;

async function verifyReference(reference: string) {
  const res = await fetch(
    `/api/paystack/verify?reference=${encodeURIComponent(reference)}`,
  );
  const data = (await res.json()) as {
    status?: string;
    reference?: string;
    trackingToken?: string;
    amount?: number;
    error?: string;
  };
  return { res, data };
}

export function CheckoutCompleteContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference")?.trim() || null;
  const { clearCart } = useCart();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    state: VerifyState;
  } | null>(null);
  const clearedRef = useRef(false);

  const requestKey = reference ? `${reference}:${attempt}` : "";

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    let timer: number | undefined;
    let polls = 0;

    async function verify(ref: string, key: string) {
      try {
        const { res, data } = await verifyReference(ref);
        if (cancelled) return;

        if (!res.ok && !data.status) {
          setResult({
            key,
            state: {
              status: "failed",
              message: data.error ?? "Payment was not completed.",
              reference: ref,
            },
          });
          return;
        }

        const payStatus = data.status ?? "";

        if (payStatus === "success") {
          if (!clearedRef.current) {
            clearCart();
            clearedRef.current = true;
          }
          setResult({
            key,
            state: {
              status: "success",
              reference: data.reference ?? ref,
              trackingToken: data.trackingToken,
              amount: data.amount ?? 0,
            },
          });
          return;
        }

        if (
          payStatus === "abandoned" ||
          payStatus === "failed" ||
          payStatus === "reversed"
        ) {
          setResult({
            key,
            state: {
              status: "failed",
              message:
                data.error ??
                (payStatus === "abandoned"
                  ? "Payment was abandoned before completion."
                  : "Payment was not successful."),
              reference: ref,
            },
          });
          return;
        }

        // pending / ongoing / processing — poll a few times
        if (polls < MAX_POLLS) {
          polls += 1;
          setResult({
            key,
            state: {
              status: "pending",
              reference: ref,
              message:
                "Paystack is still processing this payment. This can take a moment for bank transfers.",
            },
          });
          timer = window.setTimeout(() => {
            void verify(ref, key);
          }, PENDING_POLL_MS);
          return;
        }

        setResult({
          key,
          state: {
            status: "pending",
            reference: ref,
            message:
              "We’re still waiting on Paystack. You can check again, or open My orders once the charge clears.",
          },
        });
      } catch {
        if (cancelled) return;
        setResult({
          key,
          state: {
            status: "failed",
            message:
              "Could not verify payment. Check your connection and try again.",
            reference: ref,
          },
        });
      }
    }

    void verify(reference, requestKey);
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [reference, requestKey, clearCart]);

  const state: VerifyState = !reference
    ? {
        status: "failed",
        message: "Missing payment reference. Return to checkout to try again.",
      }
    : result?.key === requestKey
      ? result.state
      : {
          status: "loading",
          hint: "Confirming your payment with Paystack…",
        };

  if (state.status === "loading") {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
          <Spinner className="mx-auto h-8 w-8 text-ink" label="Verifying" />
          <p className={`${ui.eyebrowPlain} mt-6`}>Verifying payment</p>
          <p className="mt-2.5 text-sm text-neutral-600">{state.hint}</p>
          <p className="mt-2 text-xs text-muted">
            Please don’t refresh or close this page.
          </p>
        </div>
      </div>
    );
  }

  if (state.status === "pending") {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
          <Spinner className="mx-auto h-8 w-8 text-ink" label="Pending" />
          <p className={`${ui.eyebrow} mt-6`}>Paystack</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink">
            Payment processing
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {state.message}
          </p>
          {state.reference ? (
            <div className="mt-6 rounded-2xl bg-paper-2 px-4 py-3 text-xs">
              <span className="text-muted">Payment reference</span>
              <p className="mt-1 break-all font-mono font-medium text-ink">
                {state.reference}
              </p>
            </div>
          ) : null}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              className={ui.btnPrimary}
              onClick={() => {
                setAttempt((n) => n + 1);
              }}
            >
              Check again
            </button>
            <Link href="/account/orders" className={ui.btnSecondary}>
              My orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (state.status === "failed") {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
          <p className={ui.eyebrow}>Checkout</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink">
            Payment issue
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {state.message}
          </p>
          {state.reference ? (
            <div className="mt-6 rounded-2xl bg-paper-2 px-4 py-3 text-xs">
              <span className="text-muted">Payment reference</span>
              <p className="mt-1 break-all font-mono font-medium text-ink">
                {state.reference}
              </p>
            </div>
          ) : null}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {state.reference ? (
              <button
                type="button"
                className={ui.btnSecondary}
                onClick={() => {
                  setAttempt((n) => n + 1);
                }}
              >
                Retry verification
              </button>
            ) : null}
            <Link href="/checkout" className={ui.btnPrimary}>
              Return to checkout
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

        <p className={`${ui.eyebrow} mt-6`}>Order Receipt</p>
        <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
          Payment received
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">
          {state.amount > 0
            ? `${formatNaira(state.amount / 100)} charged successfully.`
            : "Thank you — your payment went through."}
        </p>

        <div className="mt-6 rounded-2xl bg-paper-2 px-4 py-3.5 text-xs">
          <span className="text-muted">Order reference</span>
          <p className="mt-1 break-all font-mono font-medium text-ink">
            {state.reference}
          </p>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          We’ll confirm dispatch or Abuja pickup by email shortly.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={
              state.trackingToken
                ? `/orders/${encodeURIComponent(state.trackingToken)}`
                : `/account/orders/${encodeURIComponent(state.reference)}`
            }
            className={`${ui.btnPrimary} group`}
          >
            <span>Track order</span>
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          </Link>
          <Link href="/shop" className={ui.btnSecondary}>
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
