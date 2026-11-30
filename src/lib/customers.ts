import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  bookings as bookingsTable,
  messages as messagesTable,
  orders as ordersTable,
} from "@/db/schema";
import { readBookings } from "@/lib/bookings-store";
import { readMessages } from "@/lib/messages-store";
import { readOrders } from "@/lib/orders-store";

export type CustomerRow = {
  email: string;
  name: string;
  phone: string;
  orderCount: number;
  bookingCount: number;
  messageCount: number;
  lastSeenAt: string;
  sources: ("order" | "booking" | "message")[];
};

function newer(a: string, b: string) {
  return new Date(a).getTime() >= new Date(b).getTime() ? a : b;
}

function isoDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function listCustomers(): Promise<CustomerRow[]> {
  const map = new Map<string, CustomerRow>();

  function touch(
    emailRaw: string,
    patch: {
      name?: string;
      phone?: string;
      at: string;
      source: CustomerRow["sources"][number];
      order?: boolean;
      booking?: boolean;
      message?: boolean;
    },
  ) {
    const email = emailRaw.trim().toLowerCase();
    if (!email || !email.includes("@")) return;
    const existing = map.get(email);
    if (!existing) {
      map.set(email, {
        email,
        name: patch.name?.trim() || "",
        phone: patch.phone?.trim() || "",
        orderCount: patch.order ? 1 : 0,
        bookingCount: patch.booking ? 1 : 0,
        messageCount: patch.message ? 1 : 0,
        lastSeenAt: patch.at,
        sources: [patch.source],
      });
      return;
    }
    if (patch.name?.trim() && !existing.name) existing.name = patch.name.trim();
    if (patch.phone?.trim() && !existing.phone) existing.phone = patch.phone.trim();
    if (patch.order) existing.orderCount += 1;
    if (patch.booking) existing.bookingCount += 1;
    if (patch.message) existing.messageCount += 1;
    existing.lastSeenAt = newer(existing.lastSeenAt, patch.at);
    if (!existing.sources.includes(patch.source)) {
      existing.sources.push(patch.source);
    }
  }

  if (isDatabaseConfigured()) {
    const db = getDb();
    // Narrow column projections avoid transferring JSONB items/delivery and message bodies.
    const [orderRows, bookingRows, messageRows] = await Promise.all([
      db
        .select({
          email: ordersTable.email,
          customer: ordersTable.customer,
          createdAt: ordersTable.createdAt,
        })
        .from(ordersTable)
        .where(inArray(ordersTable.status, ["success", "paid"]))
        .orderBy(desc(ordersTable.createdAt))
        .limit(500),
      db
        .select({
          email: bookingsTable.email,
          name: bookingsTable.name,
          phone: bookingsTable.phone,
          createdAt: bookingsTable.createdAt,
        })
        .from(bookingsTable)
        .where(eq(bookingsTable.depositPaid, true))
        .orderBy(desc(bookingsTable.createdAt))
        .limit(500),
      db
        .select({
          email: messagesTable.email,
          name: messagesTable.name,
          phone: messagesTable.phone,
          createdAt: messagesTable.createdAt,
        })
        .from(messagesTable)
        .orderBy(desc(messagesTable.createdAt))
        .limit(500),
    ]);

    for (const order of orderRows) {
      touch(order.email, {
        name: order.customer?.name,
        phone: order.customer?.phone,
        at: isoDate(order.createdAt),
        source: "order",
        order: true,
      });
    }

    for (const booking of bookingRows) {
      touch(booking.email, {
        name: booking.name,
        phone: booking.phone,
        at: isoDate(booking.createdAt),
        source: "booking",
        booking: true,
      });
    }

    for (const message of messageRows) {
      touch(message.email, {
        name: message.name,
        phone: message.phone,
        at: isoDate(message.createdAt),
        source: "message",
        message: true,
      });
    }
  } else {
    const [orders, bookings, messages] = await Promise.all([
      readOrders(),
      readBookings(),
      readMessages(),
    ]);

    for (const order of orders) {
      touch(order.email, {
        name: order.customer.name,
        phone: order.customer.phone,
        at: order.createdAt,
        source: "order",
        order: true,
      });
    }

    for (const booking of bookings) {
      touch(booking.email, {
        name: booking.name,
        phone: booking.phone,
        at: booking.createdAt,
        source: "booking",
        booking: true,
      });
    }

    for (const message of messages) {
      touch(message.email, {
        name: message.name,
        phone: message.phone,
        at: message.createdAt,
        source: "message",
        message: true,
      });
    }
  }

  return [...map.values()].sort(
    (a, b) =>
      new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime(),
  );
}
