import { count, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  bookings as bookingsTable,
  messages as messagesTable,
  orders as ordersTable,
  products as productsTable,
  services as servicesTable,
} from "@/db/schema";
import { isAuthEnabled } from "@/lib/auth-config";
import { isMailConfigured } from "@/lib/mail";
import { getMailDomain } from "@/lib/mailboxes";
import { readDeliverySettings } from "@/lib/delivery-store";
import { isStoreAdmin } from "@/lib/store-admin";
import { isUpstashRateLimitEnabled } from "@/lib/rate-limit";
import { getDb, isDatabaseConfigured } from "@/db";
import { site } from "@/lib/site";

export const instant = false;

type Check = {
  id: string;
  label: string;
  group: "backend" | "config";
  ok: boolean;
  detail: string;
};

function configured(value: string | undefined) {
  return Boolean(value?.trim());
}

function cloudinaryConfigured() {
  const raw = process.env.CLOUDINARY_URL?.trim();
  if (!raw) return false;
  return /^cloudinary:\/\/[^:]+:[^@]+@.+$/.test(raw);
}

function adminEmails() {
  return (
    process.env.STORE_ADMIN_EMAILS?.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean) ?? []
  );
}

function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`
      : "http://localhost:3000")
  );
}

export async function GET() {
  try {
    if (!(await isStoreAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const checks: Check[] = [];

    if (!isDatabaseConfigured()) {
      checks.push({
        id: "db",
        label: "Database connection",
        group: "backend",
        ok: false,
        detail: "DATABASE_URL missing or invalid",
      });
    } else {
      try {
        const started = Date.now();
        await getDb().execute(sql`SELECT 1`);
        checks.push({
          id: "db",
          label: "Database connection",
          group: "backend",
          ok: true,
          detail: `Neon responded in ${Date.now() - started}ms`,
        });
      } catch (error) {
        console.error("[health] DB ping failed:", error);
        checks.push({
          id: "db",
          label: "Database connection",
          group: "backend",
          ok: false,
          detail: "Database ping failed",
        });
      }

      try {
        const db = getDb();
        const [
          productRows,
          orderRows,
          bookingRows,
          delivery,
          messageRows,
          serviceRows,
        ] = await Promise.all([
          db.select({ value: count() }).from(productsTable),
          db
            .select({ value: count() })
            .from(ordersTable)
            .where(inArray(ordersTable.status, ["success", "paid"])),
          db
            .select({ value: count() })
            .from(bookingsTable)
            .where(eq(bookingsTable.depositPaid, true)),
          readDeliverySettings(),
          db.select({ value: count() }).from(messagesTable),
          db.select({ value: count() }).from(servicesTable),
        ]);
        const productsCount = productRows[0]?.value ?? 0;
        const ordersCount = orderRows[0]?.value ?? 0;
        const bookingsCount = bookingRows[0]?.value ?? 0;
        const servicesCount = serviceRows[0]?.value ?? 0;
        const messagesCount = messageRows[0]?.value ?? 0;
        const areas = delivery.abujaAreas?.length ?? 0;
        checks.push({
          id: "shop-data",
          label: "Shop data readable",
          group: "backend",
          ok: true,
          detail: `${productsCount} products · ${ordersCount} orders · ${bookingsCount} bookings · ${servicesCount} services · ${areas} Abuja areas · ${messagesCount} messages`,
        });
      } catch (error) {
        console.error("[health] shop data read failed:", error);
        checks.push({
          id: "shop-data",
          label: "Shop data readable",
          group: "backend",
          ok: false,
          detail: "Unable to read shop tables",
        });
      }
    }

    const admins = adminEmails();
    const mailOk = isMailConfigured();
    const paystackSecret = configured(process.env.PAYSTACK_SECRET_KEY);
    const paystackPublic = configured(
      process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
    );
    const clerkOk = isAuthEnabled();
    const cloudinaryOk = cloudinaryConfigured();
    const resendFrom = process.env.RESEND_FROM?.trim() || "not set";

    const configChecks: Array<[string, string, boolean, string]> = [
      [
        "clerk",
        "Clerk",
        clerkOk,
        clerkOk
          ? "Auth enabled with publishable + secret keys"
          : "Set NEXT_PUBLIC_AUTH_ENABLED=true and Clerk keys",
      ],
      [
        "admin-email",
        "STORE_ADMIN_EMAILS",
        admins.length > 0,
        admins.length > 0 ? admins.join(", ") : "Missing admin login emails",
      ],
      [
        "database-url",
        "DATABASE_URL",
        isDatabaseConfigured(),
        "Pooled Neon URL",
      ],
      [
        "cloudinary",
        "CLOUDINARY_URL",
        cloudinaryOk,
        cloudinaryOk
          ? "Signed uploads available for product photos"
          : "Needed for new admin image uploads",
      ],
      [
        "paystack-secret",
        "PAYSTACK_SECRET_KEY",
        paystackSecret,
        paystackSecret
          ? "Server payments enabled"
          : "Needed for checkout and booking deposits",
      ],
      [
        "paystack-public",
        "NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY",
        paystackPublic,
        paystackPublic
          ? "Public key present"
          : "Needed for Paystack.js on checkout",
      ],
      [
        "resend-key",
        "RESEND_API_KEY",
        mailOk,
        mailOk
          ? "Transactional email ready"
          : "Needed for order, booking, and contact emails",
      ],
      [
        "resend-from",
        "RESEND_FROM",
        configured(process.env.RESEND_FROM) || mailOk,
        resendFrom,
      ],
      [
        "resend-webhook",
        "RESEND_WEBHOOK_SECRET",
        configured(process.env.RESEND_WEBHOOK_SECRET),
        configured(process.env.RESEND_WEBHOOK_SECRET)
          ? `Inbound webmail ready (@${getMailDomain()})`
          : `Needed for inbound @${getMailDomain()} webmail (see RESEND_DOMAIN.md)`,
      ],
      [
        "app-url",
        "NEXT_PUBLIC_SITE_URL",
        configured(process.env.NEXT_PUBLIC_SITE_URL),
        siteUrl(),
      ],
      [
        "upstash",
        "Upstash Redis",
        isUpstashRateLimitEnabled(),
        isUpstashRateLimitEnabled()
          ? "Shared rate limits across instances"
          : "Optional — connect via Storage, then vercel env pull",
      ],
    ];

    for (const [id, label, ok, detail] of configChecks) {
      checks.push({ id, label, group: "config", ok, detail });
    }

    return NextResponse.json({
      ok: checks.every((item) => item.ok),
      checkedAt: new Date().toISOString(),
      checks,
      primaryAdmin: site.email,
    });
  } catch (error) {
    console.error("GET /api/admin/health failed:", error);
    return NextResponse.json({ error: "Health check failed." }, { status: 500 });
  }
}
