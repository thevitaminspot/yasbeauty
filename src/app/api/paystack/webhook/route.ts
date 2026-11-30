import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getPaystackSecretKey, isPaystackConfigured } from "@/lib/paystack";
import { fulfillBookingDeposit } from "@/lib/paystack-fulfill-booking";
import { fulfillPaidPaystackOrder } from "@/lib/paystack-fulfill";

function verifyPaystackSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  let secret: string;
  try {
    secret = getPaystackSecretKey();
  } catch {
    return false;
  }
  const hash = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(hash, "utf8");
  const b = Buffer.from(signature.trim().toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Paystack Dashboard → Settings → API Keys & Webhooks
 * Webhook URL: https://YOUR_DOMAIN/api/paystack/webhook
 * Events: at least charge.success
 */
export async function POST(request: Request) {
  if (!isPaystackConfigured()) {
    return NextResponse.json(
      { error: "Webhook service unavailable" },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      status?: string;
      reference?: string;
      amount?: number;
      currency?: string;
      customer?: { email?: string };
      metadata?: Record<string, unknown>;
    };
  };

  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    event.event === "charge.success" &&
    event.data?.status === "success" &&
    event.data?.reference
  ) {
    const meta = event.data.metadata ?? {};
    const kind = String(meta.kind ?? "");
    const currency = event.data.currency ?? "";

    if (kind === "booking_deposit") {
      await fulfillBookingDeposit({
        reference: event.data.reference,
        amount: event.data.amount ?? 0,
        currency,
        metadata: meta,
      });
    } else {
      await fulfillPaidPaystackOrder({
        reference: event.data.reference,
        status: event.data.status,
        amount: event.data.amount ?? 0,
        currency,
        email: event.data.customer?.email ?? "",
      });
    }
  }

  return NextResponse.json(
    { received: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
