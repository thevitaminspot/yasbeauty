import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { assertSameOriginJson, isValidEmail } from "@/lib/booking-token";
import {
  readDeliverySettings,
  resolveDeliverySelection,
} from "@/lib/delivery-store";
import type { DeliveryZone } from "@/lib/delivery-types";
import { appendOrder } from "@/lib/orders-store";
import {
  getSiteUrl,
  isPaystackConfigured,
  isSafePaystackUrl,
  nairaToKobo,
  paystackRequest,
  type PaystackInitializeResponse,
} from "@/lib/paystack";
import { readProducts } from "@/lib/products-store";
import { enforceRateLimitAsync } from "@/lib/rate-limit";

type LineInput = { id?: unknown; quantity?: unknown };

type InitializeBody = {
  email?: unknown;
  name?: unknown;
  phone?: unknown;
  city?: unknown;
  address?: unknown;
  notes?: unknown;
  deliveryZone?: unknown;
  deliveryAreaId?: unknown;
  lines?: unknown;
};

function cleanStr(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const limited = await enforceRateLimitAsync(request, "checkout");
  if (limited) return limited;

  const csrfError = assertSameOriginJson(request);
  if (csrfError) {
    return NextResponse.json({ error: csrfError }, { status: 403 });
  }

  if (!isPaystackConfigured()) {
    return NextResponse.json(
      {
        error:
          "Online checkout isn't available right now. Please try again later.",
      },
      { status: 503 },
    );
  }

  let body: InitializeBody;
  try {
    body = (await request.json()) as InitializeBody;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const email = cleanStr(body.email, 254);
  const name = cleanStr(body.name, 120);
  const phone = cleanStr(body.phone, 40);
  const city = cleanStr(body.city, 120);
  const address = cleanStr(body.address, 300);
  const notes = cleanStr(body.notes, 1000);

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  if (name.length < 2 || phone.length < 7 || !address) {
    return NextResponse.json(
      { error: "Name, phone, and delivery address are required." },
      { status: 400 },
    );
  }

  if (!Array.isArray(body.lines) || body.lines.length === 0 || body.lines.length > 50) {
    return NextResponse.json(
      { error: "Cart lines are required." },
      { status: 400 },
    );
  }

  // Deduplicate and strictly validate positive integer quantities
  const quantitiesById = new Map<string, number>();
  for (const rawLine of body.lines as LineInput[]) {
    const id = typeof rawLine?.id === "string" ? rawLine.id.trim() : "";
    const qty = Number(rawLine?.quantity);
    if (!id || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return NextResponse.json(
        { error: "Invalid product quantity in bag." },
        { status: 400 },
      );
    }
    const nextQty = (quantitiesById.get(id) ?? 0) + qty;
    if (nextQty > 20) {
      return NextResponse.json(
        { error: "Maximum 20 units per item per order." },
        { status: 400 },
      );
    }
    quantitiesById.set(id, nextQty);
  }

  const zone = body.deliveryZone as DeliveryZone;
  const areaId =
    typeof body.deliveryAreaId === "string" ? body.deliveryAreaId.trim() : undefined;

  const settings = await readDeliverySettings();
  const delivery = resolveDeliverySelection(settings, {
    zone,
    areaId,
  });
  if ("error" in delivery) {
    return NextResponse.json({ error: delivery.error }, { status: 400 });
  }

  const catalog = await readProducts();
  let resolved: {
    product: (typeof catalog)[number];
    quantity: number;
  }[];
  try {
    resolved = Array.from(quantitiesById.entries()).map(([id, quantity]) => {
      const product = catalog.find((p) => p.id === id);
      if (!product || product.isActive === false) {
        throw new Error("One or more items in your bag are unavailable.");
      }
      const stock = Math.max(0, Math.floor(product.stock ?? 0));
      if (stock <= 0) {
        throw new Error(`${product.name} is out of stock.`);
      }
      if (quantity > stock) {
        throw new Error(
          `Only ${stock} left of ${product.name}. Update your bag and try again.`,
        );
      }
      return { product, quantity };
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Invalid cart contents",
      },
      { status: 400 },
    );
  }

  const subtotal = resolved.reduce(
    (sum, row) => sum + row.product.price * row.quantity,
    0,
  );
  const total = subtotal + delivery.fee;

  if (!Number.isFinite(subtotal) || subtotal < 100 || !Number.isFinite(total)) {
    return NextResponse.json({ error: "Order total too low" }, { status: 400 });
  }

  const reference = `YBA-${Date.now()}-${randomBytes(6).toString("hex")}`;
  const amountKobo = nairaToKobo(total);
  const items = resolved.map(({ product, quantity }) => ({
    id: product.id,
    name: product.name,
    quantity,
    unitPrice: product.price,
  }));

  // Persist authoritative pending order before initializing Paystack
  await appendOrder({
    reference,
    status: "pending",
    fulfillmentStatus: "confirmed",
    amount: amountKobo,
    currency: "NGN",
    email,
    customer: {
      name,
      phone,
      city,
      address,
    },
    items,
    delivery,
    notes,
    createdAt: new Date().toISOString(),
    channel: "paystack",
  });

  try {
    const result = await paystackRequest<PaystackInitializeResponse>(
      "/transaction/initialize",
      {
        method: "POST",
        body: JSON.stringify({
          email,
          amount: amountKobo,
          currency: "NGN",
          reference,
          callback_url: `${getSiteUrl()}/checkout/complete?reference=${encodeURIComponent(reference)}`,
          metadata: {
            kind: "order",
            customer_name: name,
            customer_phone: phone,
            customer_city: city,
            customer_address: address,
            notes,
            delivery,
            subtotal,
            delivery_fee: delivery.fee,
            items,
          },
        }),
      },
    );

    if (
      !result.status ||
      !result.data?.authorization_url ||
      !isSafePaystackUrl(result.data.authorization_url)
    ) {
      return NextResponse.json(
        { error: "Could not start payment. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        authorizationUrl: result.data.authorization_url,
        accessCode: result.data.access_code,
        reference: result.data.reference,
        subtotal,
        deliveryFee: delivery.fee,
        total,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[paystack] initialize failed:", error);
    return NextResponse.json(
      { error: "Payment initialization failed. Please try again." },
      { status: 502 },
    );
  }
}
