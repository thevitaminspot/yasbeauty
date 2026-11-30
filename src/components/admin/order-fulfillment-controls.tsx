"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderFulfillment } from "@/actions/admin";
import { adminPrimaryBtn } from "@/components/admin/form-styles";
import {
  fulfillmentLabel,
  fulfillmentStatuses,
  type FulfillmentStatus,
} from "@/lib/delivery-types";

function statusPillTone(status: FulfillmentStatus) {
  switch (status) {
    case "delivered":
      return "border-ink bg-ink text-paper";
    case "sent":
    case "packed":
      return "border-line-strong bg-paper-2 text-ink";
    case "confirmed":
      return "border-line bg-white text-neutral-700";
  }
}

export function OrderFulfillmentControls({
  reference,
  status,
}: {
  reference: string;
  status: FulfillmentStatus;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const idx = fulfillmentStatuses.findIndex((s) => s.value === status);
  const next =
    idx >= 0 && idx < fulfillmentStatuses.length - 1
      ? fulfillmentStatuses[idx + 1]
      : null;

  function advance(nextStatus: FulfillmentStatus) {
    setError("");
    start(async () => {
      const result = await setOrderFulfillment(reference, nextStatus);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-2.5">
      {error ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusPillTone(
            status,
          )}`}
        >
          {fulfillmentLabel(status)}
        </span>
        {next ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => advance(next.value)}
            className={`${adminPrimaryBtn} px-4 py-2`}
          >
            {pending ? "Saving…" : `Mark ${next.label.toLowerCase()}`}
          </button>
        ) : null}
        <select
          className="rounded-xl border border-line-strong bg-white px-3 py-2 text-base font-normal normal-case tracking-normal text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/5 disabled:cursor-not-allowed disabled:opacity-45 sm:text-xs"
          value={status}
          disabled={pending}
          onChange={(e) => advance(e.target.value as FulfillmentStatus)}
          aria-label="Order fulfillment status"
        >
          {fulfillmentStatuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
