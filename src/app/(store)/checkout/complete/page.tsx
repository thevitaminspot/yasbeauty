import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutCompleteContent } from "@/app/(store)/checkout/complete/complete-content";
import { Spinner } from "@/components/ui/spinner";
import { ui } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Order Confirmation",
  robots: { index: false, follow: false },
};

function CompleteFallback() {
  return (
    <div className={ui.pageShellNarrow}>
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
        <Spinner className="mx-auto h-8 w-8 text-ink" label="Loading" />
        <p className={`${ui.eyebrowPlain} mt-6`}>Verifying payment</p>
        <p className="mt-2.5 text-sm text-neutral-600">
          Confirming your payment with Paystack…
        </p>
      </div>
    </div>
  );
}

export default function CheckoutCompletePage() {
  return (
    <Suspense fallback={<CompleteFallback />}>
      <CheckoutCompleteContent />
    </Suspense>
  );
}
