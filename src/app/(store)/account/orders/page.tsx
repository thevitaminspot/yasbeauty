import Link from "next/link";
import { Suspense } from "react";
import { OrderSummaryCard } from "@/components/account/order-summary-card";
import { PageHeader } from "@/components/page-header";
import {
  accountEmailsFromUser,
  requireAccountUser,
} from "@/lib/account";
import { getProducts } from "@/lib/products";
import { readOrdersForEmail } from "@/lib/orders-store";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "My orders",
  description: "Your Yas Beauty Allure shop orders.",
  robots: { index: false, follow: false },
};

async function OrdersBody() {
  const user = await requireAccountUser("/account/orders");
  const emails = accountEmailsFromUser(user);

  const [catalog, ...orderLists] = await Promise.all([
    getProducts(),
    ...emails.map((email) => readOrdersForEmail(email)),
  ]);

  const imageById = new Map(catalog.map((p) => [p.id, p.image] as const));

  const seen = new Set<string>();
  const orders = orderLists
    .flat()
    .filter((order) => {
      if (seen.has(order.reference)) return false;
      seen.add(order.reference);
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          eyebrow="Account"
          title="My orders"
          titleMuted={
            orders.length > 0 ? `(${orders.length})` : undefined
          }
          lede="Each order is listed separately. Open one for items, delivery status, and receipt details."
        />
        <Link href="/account/bookings" className={ui.btnGhost}>
          View studio bookings →
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-paper-2 p-8 text-center sm:p-12">
          <p className="font-sans text-lg font-semibold text-ink">
            No orders yet
          </p>
          <p className="mt-2 text-sm text-muted">
            When you place an order with this email, it will appear here.
          </p>
          <Link href="/shop" className={`${ui.btnPrimary} group mt-6`}>
            <span>Browse the shop</span>
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          {orders.map((order) => (
            <OrderSummaryCard
              key={order.reference}
              order={order}
              previews={order.items.map((item) => ({
                name: item.name,
                image: imageById.get(item.id),
              }))}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function AccountOrdersPage() {
  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-10 w-48 animate-pulse rounded-full bg-paper-2" />
              <div className="h-40 animate-pulse rounded-2xl bg-paper-2" />
            </div>
          }
        >
          <OrdersBody />
        </Suspense>
      </div>
    </div>
  );
}
