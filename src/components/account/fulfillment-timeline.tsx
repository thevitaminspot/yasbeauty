import {
  fulfillmentStepIndex,
  fulfillmentSteps,
} from "@/lib/account";
import type { FulfillmentStatus } from "@/lib/delivery-types";

export function FulfillmentTimeline({
  status,
}: {
  status: FulfillmentStatus;
}) {
  const active = fulfillmentStepIndex(status);

  return (
    <ol className="grid gap-3 sm:grid-cols-4">
      {fulfillmentSteps.map((step, index) => {
        const done = index <= active;
        const current = index === active;
        return (
          <li
            key={step.value}
            className={`relative flex flex-col justify-between rounded-2xl border p-4 transition sm:p-5 ${
              current
                ? "border-ink bg-ink text-paper"
                : done
                  ? "border-line bg-paper-2 text-ink"
                  : "border-line bg-white text-muted"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                  current
                    ? "bg-white text-ink"
                    : done
                      ? "bg-ink text-paper"
                      : "border border-line bg-paper-2 text-muted"
                }`}
              >
                {done && !current ? "✓" : index + 1}
              </span>
              {current ? (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium text-paper">
                  Current
                </span>
              ) : null}
            </div>

            <div className="mt-4">
              <p
                className={`text-sm font-semibold tracking-[-0.01em] ${
                  current
                    ? "text-paper"
                    : done
                      ? "text-ink"
                      : "text-neutral-500"
                }`}
              >
                {step.label}
              </p>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  current
                    ? "text-neutral-300"
                    : done
                      ? "text-neutral-600"
                      : "text-muted"
                }`}
              >
                {step.hint}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
