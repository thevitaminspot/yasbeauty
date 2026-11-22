import { NextResponse } from "next/server";
import { revalidateCatalog } from "@/lib/admin-catalog";
import { assertSameOriginJson } from "@/lib/booking-token";
import { readProducts, writeProducts } from "@/lib/products-store";
import { isStoreAdmin } from "@/lib/store-admin";

const MAX_PRICE_NAIRA = 100_000_000;

export async function GET() {
  if (!(await isStoreAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const products = await readProducts();
  const items = products.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    category: item.category,
    defaultPrice: item.price,
    price: item.price,
  }));

  return NextResponse.json({ items });
}

export async function PATCH(request: Request) {
  if (!(await isStoreAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const csrfError = assertSameOriginJson(request);
  if (csrfError) {
    return NextResponse.json({ error: csrfError }, { status: 403 });
  }

  let updates: { id: unknown; price: unknown }[];
  try {
    const body = (await request.json()) as { updates?: unknown };
    if (!Array.isArray(body.updates) || body.updates.length > 200) {
      return NextResponse.json(
        { error: "Invalid updates list." },
        { status: 400 },
      );
    }
    updates = body.updates as { id: unknown; price: unknown }[];
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const products = await readProducts();
  for (const row of updates) {
    const id = typeof row?.id === "string" ? row.id.trim() : "";
    const price = Number(row?.price);
    const index = products.findIndex((p) => p.id === id);
    if (!id || index < 0) {
      return NextResponse.json(
        { error: "Unknown product id." },
        { status: 400 },
      );
    }
    if (!Number.isFinite(price) || price < 100 || price > MAX_PRICE_NAIRA) {
      return NextResponse.json(
        { error: "Price must be between ₦100 and ₦100,000,000." },
        { status: 400 },
      );
    }
    products[index] = {
      ...products[index],
      price: Math.round(price),
    };
  }

  await writeProducts(products);
  revalidateCatalog();

  return NextResponse.json({
    ok: true,
    prices: Object.fromEntries(products.map((p) => [p.id, p.price])),
  });
}
