"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelUnpaidBookingRequest } from "@/actions/booking";
import { Spinner } from "@/components/ui/spinner";
import { formatNaira } from "@/lib/format";
import { openPaystackCheckout } from "@/lib/paystack-popup";
import { ui } from "@/lib/ui";

export function PayBookingDepositButton({
  bookingId,
  depositNaira,
  compact = false,
  className = "",
}: {
  bookingId: string;
  depositNaira: number;
  compact?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  async function handlePay() {
    if (paying) return;
    setPaying(true);
    setError("");

    const ensureUnpaidCancelled = () => {
      void cancelUnpaidBookingRequest({ bookingId }).catch(() => {});
    };

    try {
      const res = await fetch("/api/paystack/booking-initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });

      const data = (await res.json()) as {
        accessCode?: string;
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };

      if (!res.ok || (!data.accessCode && !data.authorizationUrl)) {
        setPaying(false);
        setError(
          data.error ?? "Could not start deposit payment. Please try again.",
        );
        return;
      }

      const goComplete = (ref: string) => {
        router.push(`/book/complete?reference=${encodeURIComponent(ref)}`);
      };

      if (data.accessCode) {
        await openPaystackCheckout(data.accessCode, {
          onSuccess: (tx) => {
            goComplete(tx.reference || data.reference || "");
          },
          onCancel: () => {
            ensureUnpaidCancelled();
            setPaying(false);
            setError(
              "Payment was not completed — this booking remains unpaid and has not been sent to the studio.",
            );
          },
          onError: (err) => {
            ensureUnpaidCancelled();
            setPaying(false);
            setError(
              err.message ||
                "Paystack could not open. Please try again in a moment.",
            );
          },
        });
        return;
      }

      window.location.assign(data.authorizationUrl!);
    } catch {
      setPaying(false);
      setError("Network error starting deposit payment. Please try again.");
    }
  }

  const label =
    depositNaira > 0
      ? `Pay ${formatNaira(depositNaira)} deposit`
      : "Pay deposit";

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => void handlePay()}
        disabled={paying}
        className={
          compact
            ? `${ui.btnPrimary} group !min-h-10 shrink-0 !px-5 !py-2 text-xs`
            : `${ui.btnPrimary} group`
        }
      >
        {paying ? (
          <>
            <Spinner
              className="h-4 w-4 text-white"
              label="Opening Paystack"
            />
            <span>Opening Paystack…</span>
          </>
        ) : (
          <>
            <span>{label}</span>
            {!compact ? (
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            ) : null}
          </>
        )}
      </button>

      {error ? (
        <p
          role="alert"
          className="mt-3 max-w-md rounded-xl border border-amber-700/20 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
