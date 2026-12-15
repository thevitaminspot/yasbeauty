import Link from "next/link";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminPanel,
  AdminQuickAction,
  AdminQuickActions,
  AdminSection,
  AdminStatCard,
} from "@/components/admin/ui";
import { readBookings, type BookingRequest } from "@/lib/bookings-store";
import { fulfillmentLabel, type FulfillmentStatus } from "@/lib/delivery-types";
import { formatNaira } from "@/lib/format";
import { readOrders } from "@/lib/orders-store";
import { readProducts } from "@/lib/products-store";
import { requireAdminPage } from "@/lib/store-admin";

export const metadata = { title: "Today" };
export const instant = false;

const badgeBase =
  "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium";

function orderBadgeClass(status: FulfillmentStatus) {
  switch (status) {
    case "delivered":
      return `${badgeBase} border-emerald-200 bg-emerald-50 text-emerald-800`;
    case "sent":
      return `${badgeBase} border-sky-200 bg-sky-50 text-sky-800`;
    case "packed":
      return `${badgeBase} border-amber-200 bg-amber-50 text-amber-900`;
    case "confirmed":
    default:
      return `${badgeBase} border-line bg-paper-2 text-ink`;
  }
}

function bookingBadgeClass(status: BookingRequest["status"]) {
  switch (status) {
    case "confirmed":
      return `${badgeBase} border-emerald-200 bg-emerald-50 text-emerald-800`;
    case "pending":
      return `${badgeBase} border-amber-200 bg-amber-50 text-amber-900`;
    case "cancelled":
      return `${badgeBase} border-red-200 bg-red-50 text-red-700`;
    case "completed":
    default:
      return `${badgeBase} border-line bg-paper-2 text-ink`;
  }
}

function bookingStatusLabel(status: BookingRequest["status"]) {
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
  }
}

function when(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function AdminTodayPage() {
  await requireAdminPage();
  const [orders, bookings, products] = await Promise.all([
    readOrders(),
    readBookings(),
    readProducts(),
  ]);

  const paidOrders = orders.filter((o) =>
    ["success", "paid", "SUCCESS", "PAID"].includes(o.status),
  );
  const revenueKobo = paidOrders.reduce((sum, o) => sum + o.amount, 0);
  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const activeProducts = products.filter((p) => p.isActive !== false);
  const unitsRemaining = activeProducts.reduce(
    (sum, p) => sum + (p.stock ?? 0),
    0,
  );
  const lowStockProducts = activeProducts
    .filter((p) => p.stock <= 5)
    .sort((a, b) => a.stock - b.stock);
  const recentOrders = orders.slice(0, 6);
  const upcoming = bookings
    .filter((b) => b.status === "pending" || b.status === "confirmed")
    .slice(0, 6);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Overview"
        title="Today"
        description={`${orders.length} orders · ${bookings.length} bookings · ${activeProducts.length} products live`}
      />

      {pendingBookings.length > 0 ? (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
            />
            <p className="text-sm text-amber-950">
              <strong className="font-semibold tabular-nums">
                {pendingBookings.length}
              </strong>{" "}
              booking{pendingBookings.length === 1 ? "" : "s"} waiting for
              confirmation.
            </p>
          </div>
          <Link
            href="/admin/bookings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink bg-ink px-4 py-1.5 text-xs font-medium tracking-[-0.01em] text-paper transition hover:bg-neutral-800 active:scale-[0.98]"
          >
            Review bookings →
          </Link>
        </div>
      ) : null}

      <AdminQuickActions>
        <AdminQuickAction href="/admin/help">Help & guide</AdminQuickAction>
        <AdminQuickAction href="/admin/system">System tests</AdminQuickAction>
        <AdminQuickAction href="/admin/orders">Review orders</AdminQuickAction>
        <AdminQuickAction href="/admin/customers">Customers</AdminQuickAction>
        <AdminQuickAction href="/admin/bookings">Manage bookings</AdminQuickAction>
        <AdminQuickAction href="/admin/availability">Block dates</AdminQuickAction>
        <AdminQuickAction href="/admin/products">Update products</AdminQuickAction>
        <AdminQuickAction href="/admin/messages">Read messages</AdminQuickAction>
      </AdminQuickActions>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          href="/admin/orders"
          label="Orders"
          value={String(orders.length)}
        />
        <AdminStatCard
          href="/admin/orders"
          label="Paid revenue"
          value={formatNaira(revenueKobo / 100)}
          hint={`${paidOrders.length} paid via Paystack`}
        />
        <AdminStatCard
          href="/admin/bookings"
          label="Bookings to accept"
          value={String(pendingBookings.length)}
        />
        <AdminStatCard
          href={
            lowStockProducts.length > 0
              ? "/admin/products?tab=low_stock"
              : "/admin/products"
          }
          label="Low stock alerts"
          value={String(lowStockProducts.length)}
          hint={`${activeProducts.length} active · ${unitsRemaining} units in stock`}
        />
      </div>

      <div className="mt-10 grid gap-8 xl:grid-cols-[1.15fr_0.85fr]">
        <AdminSection title="Recent orders" href="/admin/orders">
          <AdminPanel>
            <ul className="divide-y divide-line/70">
              {recentOrders.map((order) => (
                <li key={order.reference}>
                  <Link
                    href={`/admin/orders/${encodeURIComponent(order.reference)}`}
                    className="group block px-5 py-4 text-sm transition hover:bg-paper-2/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <p className="font-mono text-xs font-medium text-ink">
                          {order.reference}
                        </p>
                        <span
                          className={orderBadgeClass(order.fulfillmentStatus)}
                        >
                          {fulfillmentLabel(order.fulfillmentStatus)}
                        </span>
                      </div>
                      <p className="font-semibold tabular-nums tracking-[-0.01em] text-ink">
                        {formatNaira(order.amount / 100)}
                      </p>
                    </div>
                    <p className="mt-1.5 truncate text-neutral-600">
                      {order.email || order.customer.name}
                      <span className="mx-1.5 text-neutral-300">·</span>
                      <span className="capitalize">{order.channel}</span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="tabular-nums">
                        {when(order.createdAt)}
                      </span>
                      <span className="font-medium text-neutral-500 transition group-hover:text-ink">
                        Open →
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
              {recentOrders.length === 0 ? (
                <AdminEmptyState>No orders yet.</AdminEmptyState>
              ) : null}
            </ul>
          </AdminPanel>
        </AdminSection>

        <div className="space-y-8">
          <AdminSection title="Studio bookings" href="/admin/bookings">
            <AdminPanel>
              <ul className="divide-y divide-line/70">
                {upcoming.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/admin/bookings?focus=${encodeURIComponent(row.id)}`}
                      className="group block px-5 py-4 text-sm transition hover:bg-paper-2/60"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-medium tracking-[-0.01em] text-ink">
                          {row.serviceName}
                        </p>
                        <span className={bookingBadgeClass(row.status)}>
                          {bookingStatusLabel(row.status)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-neutral-600">
                        {row.name}
                        <span className="mx-1.5 text-neutral-300">·</span>
                        <span className="tabular-nums">
                          {row.preferredDate} · {row.preferredTime}
                        </span>
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
                        <span className="tabular-nums">
                          {row.depositAmount > 0
                            ? `Deposit ${formatNaira(row.depositAmount / 100)}`
                            : "Deposit paid"}
                        </span>
                        <span className="font-medium text-neutral-500 transition group-hover:text-ink">
                          Open →
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
                {upcoming.length === 0 ? (
                  <AdminEmptyState>No bookings on the board.</AdminEmptyState>
                ) : null}
              </ul>
            </AdminPanel>
          </AdminSection>

          {lowStockProducts.length > 0 ? (
            <AdminSection
              title="Stock watch"
              href="/admin/products?tab=low_stock"
            >
              <AdminPanel>
                <ul className="divide-y divide-line/70">
                  {lowStockProducts.slice(0, 6).map((product) => (
                    <li key={product.id}>
                      <Link
                        href="/admin/products?tab=low_stock"
                        className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm transition hover:bg-paper-2/60"
                      >
                        <span className="truncate font-medium text-ink">
                          {product.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                            product.stock <= 0
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {product.stock <= 0
                            ? "Out of stock"
                            : `${product.stock} left`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </AdminPanel>
            </AdminSection>
          ) : null}
        </div>
      </div>
    </div>
  );
}
