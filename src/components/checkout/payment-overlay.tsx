import { Spinner } from "@/components/ui/spinner";

type PaymentOverlayProps = {
  title: string;
  message: string;
};

/** Full-viewport lock while preparing or confirming payment. */
export function PaymentOverlay({ title, message }: PaymentOverlayProps) {
  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 px-6 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-overlay-title"
      aria-describedby="payment-overlay-desc"
    >
      <div className="animate-modal-in w-full max-w-sm rounded-3xl border border-white/15 bg-ink px-8 py-10 text-center text-paper shadow-2xl">
        <Spinner className="mx-auto h-8 w-8 text-paper" label={title} />
        <p
          id="payment-overlay-title"
          className="mt-6 font-sans text-lg font-semibold tracking-[-0.02em] text-paper"
        >
          {title}
        </p>
        <p
          id="payment-overlay-desc"
          className="mt-2.5 text-sm leading-relaxed text-neutral-400"
        >
          {message}
        </p>
      </div>
    </div>
  );
}
