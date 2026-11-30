import Image from "next/image";
import Link from "next/link";
import {
  StatusPill,
  fulfillmentTone,
} from "@/components/account/status-pill";
import { formatAccountDate } from "@/lib/account";
import { fulfillmentLabel } from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import type { StoredOrder } from "@/lib/orders-store";
import { ui } from "@/lib/ui";

type Preview = { image?: string; name: string };

export function OrderSummaryCard({
  order,
  previews,
}: {
  order: StoredOrder;
  previews: Preview[];
}) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const shown = previews.slice(0, 4);
  const extra = Math.max(0, previews.length - shown.length);

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white transition-colors duration-200 hover:border-neutral-300">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-paper-2/60 px-5 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPill
              label={fulfillmentLabel(order.fulfillmentStatus)}
              tone={fulfillmentTone(order.fulfillmentStatus)}
            />
            <span className="text-xs text-muted">
              {formatAccountDate(order.createdAt)}
            </span>
          </div>
          <p className="font-mono text-xs text-neutral-500">
            {order.reference}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-base font-semibold tabular-nums text-ink sm:text-lg">
            {formatNaira(order.amount / 100)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"}
            {order.delivery ? ` · ${order.delivery.areaName}` : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center">
          {shown.map((item, index) => (
            <span
              key={`${order.reference}-preview-${index}`}
              className="relative -ml-2 h-14 w-12 overflow-hidden rounded-xl border-2 border-white bg-paper-2 first:ml-0"
              style={{ zIndex: shown.length - index }}
            >
              {item.image ? (
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center text-[10px] text-muted">
                  —
                </span>
              )}
            </span>
          ))}
          {extra > 0 ? (
            <span className="ml-3 shrink-0 rounded-full bg-paper-2 px-2.5 py-1 text-xs font-medium text-neutral-600">
              +{extra}
            </span>
          ) : null}
        </div>

        <Link
          href={`/account/orders/${encodeURIComponent(order.reference)}`}
          className={`${ui.btnSecondary} !min-h-10 shrink-0 !px-5 !py-2 text-xs`}
        >
          View order →
        </Link>
      </div>
    </article>
  );
}
