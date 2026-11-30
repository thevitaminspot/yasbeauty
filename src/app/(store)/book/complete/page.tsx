import type { Metadata } from "next";
import { Suspense } from "react";
import { BookCompleteContent } from "@/app/(store)/book/complete/complete-content";
import { Spinner } from "@/components/ui/spinner";
import { ui } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Deposit Confirmation",
  robots: { index: false, follow: false },
};

function Fallback() {
  return (
    <div className={ui.pageShellNarrow}>
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
        <Spinner className="mx-auto h-8 w-8 text-ink" label="Loading" />
        <p className="mt-6 text-sm font-medium text-ink">
          Confirming your deposit…
        </p>
        <p className="mt-2 text-xs text-muted">
          Verifying payment status with Paystack.
        </p>
      </div>
    </div>
  );
}

export default function BookCompletePage() {
  return (
    <Suspense fallback={<Fallback />}>
      <BookCompleteContent />
    </Suspense>
  );
}
