"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  adminField,
  adminPillTab,
  adminPillTabActive,
  adminPillTabIdle,
} from "@/components/admin/form-styles";
import { OrderFulfillmentControls } from "@/components/admin/order-fulfillment-controls";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import {
  fulfillmentLabel,
  fulfillmentStatuses,
  type FulfillmentStatus,
} from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import type { StoredOrder } from "@/lib/orders-store";

function when(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function fulfillmentPillClass(status: FulfillmentStatus) {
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

const tabs: { value: "all" | FulfillmentStatus; label: string }[] = [
  { value: "all", label: "All" },
  ...fulfillmentStatuses,
];

export function OrdersList({ orders }: { orders: StoredOrder[] }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | FulfillmentStatus>("all");

  const counts = useMemo(() => {
    const next: Record<"all" | FulfillmentStatus, number> = {
      all: orders.length,
      confirmed: 0,
      packed: 0,
      sent: 0,
      delivered: 0,
    };
    for (const order of orders) {
      next[order.fulfillmentStatus] += 1;
    }
    return next;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "all" && order.fulfillmentStatus !== tab) return false;
      if (!q) return true;
      return `${order.reference} ${order.email} ${order.customer.name} ${order.customer.phone} ${order.fulfillmentStatus} ${order.delivery?.areaName ?? ""} ${order.notes ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, query, tab]);

  const pagination = usePaginatedList(filtered, `${query}:${tab}`);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((item) => {
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={`${adminPillTab} ${
                  active ? adminPillTabActive : adminPillTabIdle
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`tabular-nums ${
                    active ? "text-paper/75" : "text-muted"
                  }`}
                >
                  {counts[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search orders…"
          className={`${adminField} mt-0 w-full sm:max-w-xs`}
        />
      </div>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>
            {query.trim() || tab !== "all"
              ? "No orders match."
              : "No recorded orders yet."}
          </AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap
          pagination={pagination.tablePaginationProps("orders")}
          scroll={false}
        >
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((order) => {
              const href = `/admin/orders/${encodeURIComponent(order.reference)}`;
              const addressLine = [order.customer.address, order.customer.city]
                .filter(Boolean)
                .join(", ");
              return (
                <li
                  key={order.reference}
                  className="px-5 py-5 transition-colors hover:bg-paper-2/50 sm:px-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={href}
                        className="font-mono text-xs font-medium text-ink underline-offset-4 hover:underline"
                      >
                        {order.reference}
                      </Link>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${fulfillmentPillClass(
                          order.fulfillmentStatus,
                        )}`}
                      >
                        {fulfillmentLabel(order.fulfillmentStatus)}
                      </span>
                      <span className="text-xs tabular-nums text-muted">
                        {when(order.createdAt)}
                      </span>
                    </div>
                    <p className="font-sans text-lg font-semibold tabular-nums tracking-[-0.02em] text-ink">
                      {formatNaira(order.amount / 100)}
                    </p>
                  </div>

                  <Link href={href} className="group mt-3 block">
                    <p className="text-sm text-ink">
                      <span className="font-medium">
                        {order.customer.name || "Guest"}
                      </span>
                      <span className="text-muted">
                        {" "}
                        · {order.email}
                        {order.customer.phone
                          ? ` · ${order.customer.phone}`
                          : ""}
                      </span>
                    </p>
                    {addressLine ? (
                      <p className="mt-1 text-sm text-muted">{addressLine}</p>
                    ) : null}
                    {order.delivery ? (
                      <p className="mt-1 text-sm text-muted">
                        Delivery: {order.delivery.areaName} ·{" "}
                        <span className="tabular-nums text-neutral-700">
                          {formatNaira(order.delivery.fee)}
                        </span>
                      </p>
                    ) : null}
                    {order.notes?.trim() ? (
                      <p className="mt-2 rounded-xl border border-line bg-paper-2/70 px-3.5 py-2 text-sm text-neutral-700">
                        Notes: {order.notes.trim()}
                      </p>
                    ) : null}
                    <ul className="mt-3 space-y-1 text-sm text-neutral-700">
                      {order.items.map((item) => (
                        <li key={`${order.reference}-${item.id}`}>
                          <span className="font-medium tabular-nums text-ink">
                            {item.quantity}×
                          </span>{" "}
                          {item.name}{" "}
                          <span className="tabular-nums text-muted">
                            · {formatNaira(item.unitPrice)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs font-medium text-muted transition group-hover:text-ink">
                      View details →
                    </p>
                  </Link>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
                    <OrderFulfillmentControls
                      reference={order.reference}
                      status={order.fulfillmentStatus}
                    />
                    {order.accessToken ? (
                      <Link
                        href={`/orders/${encodeURIComponent(order.accessToken)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2"
                      >
                        <span>Tracking link</span>
                        <span aria-hidden>↗</span>
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </PaginatedTableWrap>
      )}
    </div>
  );
}
