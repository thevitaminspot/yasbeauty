import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { readFile, writeFile } from "fs/promises";
import { getDb, isDatabaseConfigured } from "@/db";
import { orders as ordersTable } from "@/db/schema";
import { ordersFilePath } from "@/lib/data-paths";
import {
  normalizeFulfillmentStatus,
  type FulfillmentStatus,
  type OrderDelivery,
} from "@/lib/delivery-types";

export type StoredOrder = {
  reference: string;
  /** Paystack payment status ("pending" before verification, "success" once paid) */
  status: string;
  fulfillmentStatus: FulfillmentStatus;
  amount: number;
  currency: string;
  email: string;
  customer: {
    name: string;
    phone: string;
    city: string;
    address: string;
  };
  items: { id: string; name: string; quantity: number; unitPrice: number }[];
  delivery?: OrderDelivery | null;
  notes?: string;
  createdAt: string;
  channel: "paystack" | "whatsapp";
};

function rowToOrder(row: typeof ordersTable.$inferSelect): StoredOrder {
  return {
    reference: row.reference,
    status: row.status,
    fulfillmentStatus: normalizeFulfillmentStatus(
      row.fulfillmentStatus ?? row.status,
    ),
    amount: row.amount,
    currency: row.currency,
    email: row.email,
    customer: row.customer,
    items: row.items,
    delivery: row.delivery ?? null,
    notes: row.notes ?? "",
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
    channel: row.channel,
  };
}

function normalizeStored(order: StoredOrder): StoredOrder {
  return {
    ...order,
    fulfillmentStatus: normalizeFulfillmentStatus(
      order.fulfillmentStatus ?? order.status,
    ),
    delivery: order.delivery ?? null,
    notes: order.notes ?? "",
  };
}

async function readOrdersFile(): Promise<StoredOrder[]> {
  try {
    const raw = await readFile(ordersFilePath, "utf8");
    const parsed = JSON.parse(raw) as StoredOrder[];
    return parsed.map(normalizeStored);
  } catch {
    return [];
  }
}

const PAID_ORDER_STATUSES = ["success", "paid"] as const;

export function isOrderPaid(order: Pick<StoredOrder, "status">): boolean {
  return order.status === "success" || order.status === "paid";
}

/** Reads confirmed/paid orders only (strict paid allowlist). */
export async function readOrders(limit = 500): Promise<StoredOrder[]> {
  const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(ordersTable)
      .where(inArray(ordersTable.status, [...PAID_ORDER_STATUSES]))
      .orderBy(desc(ordersTable.createdAt))
      .limit(safeLimit);
    return rows.map(rowToOrder);
  }
  const all = await readOrdersFile();
  return all.filter((o) => isOrderPaid(o)).slice(0, safeLimit);
}

export async function readOrdersForEmail(email: string): Promise<StoredOrder[]> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];

  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(ordersTable)
      .where(
        and(
          inArray(ordersTable.status, [...PAID_ORDER_STATUSES]),
          sql`LOWER(TRIM(${ordersTable.email})) = ${normalized}`,
        ),
      )
      .orderBy(desc(ordersTable.createdAt))
      .limit(200);
    return rows.map(rowToOrder);
  }

  const all = await readOrdersFile();
  return all.filter(
    (o) =>
      isOrderPaid(o) && o.email.trim().toLowerCase() === normalized,
  );
}

export async function getOrderByReference(
  reference: string,
): Promise<StoredOrder | null> {
  const ref = reference.trim();
  if (!ref) return null;

  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.reference, ref))
      .limit(1);
    return rows[0] ? rowToOrder(rows[0]) : null;
  }

  const orders = await readOrdersFile();
  return orders.find((o) => o.reference === ref) ?? null;
}

/**
 * Persists a server-authoritative order record (atomic on conflict).
 * Returns true when newly inserted, false if reference already existed.
 */
export async function appendOrder(order: StoredOrder): Promise<boolean> {
  const next = normalizeStored({
    ...order,
    fulfillmentStatus: order.fulfillmentStatus ?? "confirmed",
  });

  if (isDatabaseConfigured()) {
    const db = getDb();
    const inserted = await db
      .insert(ordersTable)
      .values({
        reference: next.reference,
        status: next.status,
        fulfillmentStatus: next.fulfillmentStatus,
        amount: next.amount,
        currency: next.currency,
        email: next.email,
        customer: next.customer,
        items: next.items,
        delivery: next.delivery ?? null,
        notes: next.notes ?? "",
        channel: next.channel,
        createdAt: new Date(next.createdAt),
      })
      .onConflictDoNothing({ target: ordersTable.reference })
      .returning({ reference: ordersTable.reference });
    return inserted.length > 0;
  }

  const existing = await readOrdersFile();
  if (existing.some((o) => o.reference === next.reference)) return false;

  existing.unshift(next);
  await writeFile(
    ordersFilePath,
    `${JSON.stringify(existing.slice(0, 500), null, 2)}\n`,
    "utf8",
  );
  return true;
}

/**
 * Atomically confirms a server-created pending order only when the verified
 * Paystack amount & currency match the authoritative server total.
 */
export async function confirmPendingOrder(input: {
  reference: string;
  paidAmount: number;
  currency: string;
}): Promise<{
  ok: boolean;
  transitioned: boolean;
  order: StoredOrder | null;
  reason?: string;
}> {
  const ref = input.reference.trim();
  const currency = input.currency.trim().toUpperCase();
  if (!ref || currency !== "NGN" || !Number.isFinite(input.paidAmount)) {
    return {
      ok: false,
      transitioned: false,
      order: null,
      reason: "Invalid payment verification payload.",
    };
  }

  const existing = await getOrderByReference(ref);
  if (!existing) {
    return {
      ok: false,
      transitioned: false,
      order: null,
      reason: "Unknown order reference.",
    };
  }

  if (existing.currency.toUpperCase() !== currency) {
    return {
      ok: false,
      transitioned: false,
      order: existing,
      reason: "Payment currency mismatch.",
    };
  }

  if (input.paidAmount < existing.amount) {
    return {
      ok: false,
      transitioned: false,
      order: existing,
      reason: "Paid amount is less than the order total.",
    };
  }

  if (isOrderPaid(existing)) {
    return { ok: true, transitioned: false, order: existing };
  }

  if (isDatabaseConfigured()) {
    const db = getDb();
    const updated = await db
      .update(ordersTable)
      .set({
        status: "success",
        fulfillmentStatus: "confirmed",
      })
      .where(
        and(
          eq(ordersTable.reference, ref),
          eq(ordersTable.status, "pending"),
          eq(ordersTable.currency, "NGN"),
        ),
      )
      .returning();

    if (updated[0]) {
      return { ok: true, transitioned: true, order: rowToOrder(updated[0]) };
    }
    const refreshed = await getOrderByReference(ref);
    return {
      ok: Boolean(refreshed && isOrderPaid(refreshed)),
      transitioned: false,
      order: refreshed,
    };
  }

  const orders = await readOrdersFile();
  const index = orders.findIndex((o) => o.reference === ref);
  if (index < 0) {
    return { ok: false, transitioned: false, order: null };
  }
  if (isOrderPaid(orders[index])) {
    return { ok: true, transitioned: false, order: orders[index] };
  }
  if (orders[index].status !== "pending") {
    return {
      ok: false,
      transitioned: false,
      order: orders[index],
      reason: "Order is not pending payment.",
    };
  }
  const confirmed: StoredOrder = {
    ...orders[index],
    status: "success",
    fulfillmentStatus: "confirmed",
  };
  orders[index] = confirmed;
  await writeFile(
    ordersFilePath,
    `${JSON.stringify(orders.slice(0, 500), null, 2)}\n`,
    "utf8",
  );
  return { ok: true, transitioned: true, order: confirmed };
}

export async function updateOrderFulfillment(
  reference: string,
  fulfillmentStatus: FulfillmentStatus,
): Promise<StoredOrder | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const updated = await db
      .update(ordersTable)
      .set({ fulfillmentStatus })
      .where(eq(ordersTable.reference, reference))
      .returning();
    return updated[0] ? rowToOrder(updated[0]) : null;
  }

  const orders = await readOrdersFile();
  const index = orders.findIndex((o) => o.reference === reference);
  if (index < 0) return null;
  orders[index] = { ...orders[index], fulfillmentStatus };
  await writeFile(
    ordersFilePath,
    `${JSON.stringify(orders.slice(0, 500), null, 2)}\n`,
    "utf8",
  );
  return orders[index];
}
