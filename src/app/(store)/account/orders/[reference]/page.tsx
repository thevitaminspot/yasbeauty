import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { FulfillmentTimeline } from "@/components/account/fulfillment-timeline";
import {
  StatusPill,
  fulfillmentTone,
} from "@/components/account/status-pill";
import {
  accountEmailsFromUser,
  emailMatchesAccount,
  formatAccountDate,
  requireAccountUser,
} from "@/lib/account";
import { fulfillmentLabel } from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import { getOrderByReference, isOrderPaid } from "@/lib/orders-store";
import { getProducts } from "@/lib/products";
import { ui } from "@/lib/ui";

type PageProps = {
  params: Promise<{ reference: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { reference } = await params;
  return {
    title: `Order ${decodeURIComponent(reference)}`,
    description: "Order details from Yas Beauty Allure.",
    robots: { index: false, follow: false },
  };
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

async function OrderDetailBody({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference: referenceParam } = await params;
  const reference = decodeURIComponent(referenceParam);
  const user = await requireAccountUser(
    `/account/orders/${encodeURIComponent(reference)}`,
  );
  const emails = accountEmailsFromUser(user);

  const [order, catalog] = await Promise.all([
    getOrderByReference(reference),
    getProducts(),
  ]);

  if (!order || !isOrderPaid(order) || !emailMatchesAccount(order.email, emails)) {
    notFound();
  }

  const imageById = new Map(
    catalog.map((p) => [p.id, { image: p.image, slug: p.slug }] as const),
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
      <Link
        href="/account/orders"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
      >
        ← All orders
      </Link>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:mt-8">
        <div className="min-w-0">
          <p className={ui.eyebrow}>Order Receipt</p>
          <h1 className={`${ui.pageTitle} mt-3`}>Order details</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Placed {formatAccountDate(order.createdAt, true)}
          </p>
          <p className="mt-1 font-mono text-xs text-muted">{order.reference}</p>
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
            const href = product?.slug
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
                  <span className="mt-1 block text-xs text-muted tabular-nums">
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
            <DetailRow
              label="Email"
              value={<span className="break-all">{order.email}</span>}
            />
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
    </>
  );
}

export default function AccountOrderDetailPage({ params }: PageProps) {
  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-9 w-32 animate-pulse rounded-full bg-paper-2" />
              <div className="h-52 animate-pulse rounded-3xl bg-paper-2" />
            </div>
          }
        >
          <OrderDetailBody params={params} />
        </Suspense>
      </div>
    </div>
  );
}
