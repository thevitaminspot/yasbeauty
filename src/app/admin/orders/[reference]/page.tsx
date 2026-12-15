import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderFulfillmentControls } from "@/components/admin/order-fulfillment-controls";
import { OrderTrackingLinkCard } from "@/components/admin/order-tracking-link-card";
import { AdminPageHeader, AdminPanel } from "@/components/admin/ui";
import { fulfillmentLabel } from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import {
  ensureOrderAccessToken,
  getOrderByReference,
} from "@/lib/orders-store";
import { getCanonicalSiteUrl } from "@/lib/site";
import { requireAdminPage } from "@/lib/store-admin";

export const instant = false;

type PageProps = {
  params: Promise<{ reference: string }>;
};

function when(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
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

export async function generateMetadata({ params }: PageProps) {
  const { reference } = await params;
  return { title: `Order ${decodeURIComponent(reference)}` };
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  await requireAdminPage();
  const { reference: raw } = await params;
  const reference = decodeURIComponent(raw);
  const order = await getOrderByReference(reference);
  if (!order || (order.status !== "success" && order.status !== "paid")) {
    notFound();
  }

  const accessToken = await ensureOrderAccessToken(order);
  const canonicalOrigin = getCanonicalSiteUrl();
  const addressLine = [order.customer.address, order.customer.city]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition hover:border-ink hover:bg-paper-2 hover:text-ink"
      >
        ← All orders
      </Link>

      <div className="mt-5">
        <AdminPageHeader
          eyebrow="Shop"
          title="Order"
          description={`${order.reference} · ${fulfillmentLabel(order.fulfillmentStatus)} · ${when(order.createdAt)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 space-y-5">
          <AdminPanel className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-xs font-medium text-ink">
                {order.reference}
              </p>
              <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                {fulfillmentLabel(order.fulfillmentStatus)}
              </span>
            </div>
            <p className="font-sans text-3xl font-semibold tabular-nums tracking-[-0.02em] text-ink">
              {formatNaira(order.amount / 100)}
            </p>
          </div>

          <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted">Customer</dt>
              <dd className="mt-1.5 space-y-0.5 text-ink">
                <p className="font-medium text-ink">
                  {order.customer.name || "Guest"}
                </p>
                <p className="break-all text-neutral-600">{order.email}</p>
                {order.customer.phone ? (
                  <p className="tabular-nums text-neutral-600">
                    {order.customer.phone}
                  </p>
                ) : null}
              </dd>
            </div>
            {addressLine ? (
              <div>
                <dt className="text-xs font-medium text-muted">Ship to</dt>
                <dd className="mt-1.5 leading-relaxed text-neutral-700">
                  {addressLine}
                </dd>
              </div>
            ) : null}
            {order.delivery ? (
              <div>
                <dt className="text-xs font-medium text-muted">Delivery</dt>
                <dd className="mt-1.5 text-neutral-700">
                  <span>{order.delivery.areaName}</span>
                  <span className="mx-1.5 text-neutral-300">·</span>
                  <span className="font-medium tabular-nums text-ink">
                    {formatNaira(order.delivery.fee)}
                  </span>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs font-medium text-muted">Payment</dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-neutral-700">
                <span className="inline-flex items-center rounded-full border border-ink bg-ink px-2.5 py-0.5 text-[11px] font-medium capitalize text-paper">
                  {order.status}
                </span>
                <span className="capitalize text-neutral-600">
                  {order.channel}
                </span>
              </dd>
            </div>
            {order.notes?.trim() ? (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-muted">Notes</dt>
                <dd className="mt-1.5 rounded-xl border border-line bg-paper-2/70 px-4 py-3 leading-relaxed text-neutral-700">
                  {order.notes.trim()}
                </dd>
              </div>
            ) : null}
          </dl>

          <h2 className="mt-8 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-line/70 border-t border-line">
            {order.items.map((item) => (
              <li
                key={`${order.reference}-${item.id}`}
                className="flex items-baseline justify-between gap-4 py-3.5 text-sm"
              >
                <span className="text-ink">
                  <span className="font-medium tabular-nums">
                    {item.quantity}×
                  </span>{" "}
                  {item.name}
                </span>
                <span className="shrink-0 font-medium tabular-nums text-ink">
                  {formatNaira(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </AdminPanel>

        <OrderTrackingLinkCard
          token={accessToken}
          canonicalOrigin={canonicalOrigin}
        />
        </div>

        <AdminPanel className="h-fit p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Fulfillment
          </h2>
          <div className="mt-4">
            <OrderFulfillmentControls
              reference={order.reference}
              status={order.fulfillmentStatus}
            />
          </div>
          <p className="mt-6 rounded-xl border border-line bg-paper-2/70 px-4 py-3 text-xs leading-relaxed text-muted">
            Status changes email the customer and admin with the brand layout.
          </p>
        </AdminPanel>
      </div>
    </div>
  );
}
