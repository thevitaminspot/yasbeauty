import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { FulfillmentTimeline } from "@/components/account/fulfillment-timeline";
import {
  StatusPill,
  fulfillmentTone,
} from "@/components/account/status-pill";
import { formatAccountDate } from "@/lib/account";
import {
  fulfillmentLabel,
  type FulfillmentStatus,
} from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import { getOrderByAccessToken, isOrderPaid } from "@/lib/orders-store";
import { readProducts } from "@/lib/products-store";
import { site, whatsappHref } from "@/lib/site";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Track Order",
  description: "Live order tracking for Yas Beauty Allure.",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ token: string }>;
};

function orderHeadline(status: FulfillmentStatus) {
  switch (status) {
    case "delivered":
      return "Order delivered";
    case "sent":
      return "On the way";
    case "packed":
      return "Order packed";
    case "confirmed":
    default:
      return "Payment received";
  }
}

function orderNextStep(status: FulfillmentStatus) {
  switch (status) {
    case "delivered":
      return "Thanks for shopping with Yas Beauty Allure.";
    case "sent":
      return "Your package has left our studio. Keep your phone nearby in case the courier calls.";
    case "packed":
      return "Your items are packed and ready for dispatch. We’ll email you once they’re on the way.";
    case "confirmed":
    default:
      return "We’re preparing your package at our Abuja studio and will email you when it’s packed.";
  }
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  if (value == null || value === "") return null;
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-3 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-4">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{value}</dd>
    </div>
  );
}

async function OrderTrackingBody({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token: raw } = await params;
  const token = decodeURIComponent(raw);

  const [order, catalog] = await Promise.all([
    getOrderByAccessToken(token),
    readProducts(),
  ]);

  if (!order || !isOrderPaid(order)) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white px-6 py-14 text-center sm:px-10">
        <p className={ui.eyebrow}>Order Tracking</p>
        <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink">
          We can’t find that order.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          Check the tracking link from your confirmation email, or reach out to
          our Abuja studio on WhatsApp.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/shop" className={ui.btnPrimary}>
            Back to shop
          </Link>
          <a
            href={whatsappHref("Hi Yas Beauty Allure, I need help tracking my order.")}
            target="_blank"
            rel="noopener noreferrer"
            className={ui.btnSecondary}
          >
            WhatsApp us
          </a>
        </div>
      </div>
    );
  }

  const imageById = new Map(
    catalog.map(
      (p) => [p.id, { image: p.image, slug: p.slug, isActive: p.isActive !== false }] as const,
    ),
  );
  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const deliveryFee = order.delivery?.fee ?? 0;
  const addressLine = [order.customer.address, order.customer.city]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="min-w-0">
          <p className={ui.eyebrow}>Order Tracking</p>
          <h1 className={`${ui.pageTitle} mt-3`}>
            {orderHeadline(order.fulfillmentStatus)}
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-neutral-600">
            {orderNextStep(order.fulfillmentStatus)}
          </p>
          <p className="mt-2 font-mono text-xs text-muted">
            {order.reference} · Placed {formatAccountDate(order.createdAt, true)}
          </p>
        </div>
        <StatusPill
          label={fulfillmentLabel(order.fulfillmentStatus)}
          tone={fulfillmentTone(order.fulfillmentStatus)}
        />
      </header>

      <section className="mt-8 sm:mt-10">
        <h2 className={ui.eyebrowPlain}>Fulfillment status</h2>
        <div className="mt-4">
          <FulfillmentTimeline status={order.fulfillmentStatus} />
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-line bg-white p-6 sm:mt-10 sm:p-8">
        <h2 className={ui.eyebrowPlain}>Items</h2>
        <ul className="mt-5 divide-y divide-line">
          {order.items.map((item) => {
            const product = imageById.get(item.id);
            const href =
              product?.slug && product.isActive
                ? `/products/${product.slug}`
                : "/shop";
            return (
              <li
                key={`${order.reference}-${item.id}`}
                className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-4 py-4 first:pt-0 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]"
              >
                <Link
                  href={href}
                  className="relative aspect-[4/5] overflow-hidden rounded-xl bg-paper-2"
                >
                  {product?.image ? (
                    <Image
                      src={product.image}
                      alt={item.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  ) : null}
                </Link>
                <Link href={href} className="min-w-0">
                  <span className="block font-sans text-base font-semibold leading-snug text-ink transition hover:opacity-70">
                    {item.name}
                  </span>
                  <span className="mt-1 block text-xs tabular-nums text-muted">
                    Qty {item.quantity} · {formatNaira(item.unitPrice)} each
                  </span>
                </Link>
                <p className="shrink-0 self-start pt-0.5 text-sm font-semibold tabular-nums text-ink sm:self-center">
                  {formatNaira(item.unitPrice * item.quantity)}
                </p>
              </li>
            );
          })}
        </ul>

        <dl className="mt-4 space-y-2.5 border-t border-line pt-5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium tabular-nums text-ink">
              {formatNaira(itemsSubtotal)}
            </dd>
          </div>
          {order.delivery ? (
            <div className="flex justify-between gap-4">
              <dt className="min-w-0 text-muted">
                Delivery
                <span className="mt-0.5 block text-xs text-neutral-400">
                  {order.delivery.areaName}
                </span>
              </dt>
              <dd className="shrink-0 font-medium tabular-nums text-ink">
                {formatNaira(deliveryFee)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 border-t border-line pt-4 text-base font-semibold text-ink">
            <dt>Total paid</dt>
            <dd className="tabular-nums">
              {formatNaira(order.amount / 100)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-paper-2 p-6 sm:p-8">
          <h2 className={ui.eyebrowPlain}>Delivery details</h2>
          <dl className="mt-4 divide-y divide-line">
            <DetailRow label="Name" value={order.customer.name} />
            <DetailRow label="Address" value={addressLine || null} />
            <DetailRow
              label="Area"
              value={order.delivery?.areaName ?? null}
            />
            <DetailRow label="Phone" value={order.customer.phone} />
          </dl>
        </div>

        <div className="rounded-3xl bg-paper-2 p-6 sm:p-8">
          <h2 className={ui.eyebrowPlain}>Payment details</h2>
          <dl className="mt-4 divide-y divide-line">
            <DetailRow label="Method" value="Paystack" />
            <DetailRow
              label="Amount"
              value={
                <span className="font-semibold tabular-nums">
                  {formatNaira(order.amount / 100)}
                </span>
              }
            />
            <DetailRow
              label="Reference"
              value={
                <span className="break-all font-mono text-xs text-neutral-600">
                  {order.reference}
                </span>
              }
            />
            <DetailRow label="Studio" value={site.address.label} />
          </dl>
        </div>
      </section>

      {order.notes?.trim() ? (
        <section className="mt-6 rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 className={ui.eyebrowPlain}>Order notes</h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-700">
            {order.notes.trim()}
          </p>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap items-center gap-4 text-sm">
        <Link href="/shop" className={ui.btnPrimary}>
          Keep shopping
        </Link>
        <a
          href={whatsappHref(
            `Hi Yas Beauty Allure, I have a question about order ${order.reference}.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={ui.btnSecondary}
        >
          WhatsApp us
        </a>
      </div>
    </>
  );
}

export default function PublicOrderTrackingPage({ params }: PageProps) {
  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-9 w-40 animate-pulse rounded-full bg-paper-2" />
              <div className="h-52 animate-pulse rounded-3xl bg-paper-2" />
            </div>
          }
        >
          <OrderTrackingBody params={params} />
        </Suspense>
      </div>
    </div>
  );
}
