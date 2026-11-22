import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { readAvailability } from "@/lib/availability-store";
import { readDeliverySettings } from "@/lib/delivery-store";
import { readProducts } from "@/lib/products-store";
import { readServices } from "@/lib/services-store";
import { assertSameOriginJson } from "@/lib/booking-token";
import { isStoreAdmin } from "@/lib/store-admin";

export const instant = false;

export async function GET() {
  try {
    if (!(await isStoreAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        database: false,
        products: 0,
        services: 0,
        abujaAreas: 0,
      });
    }

    const [products, services, delivery] = await Promise.all([
      readProducts(),
      readServices(),
      readDeliverySettings(),
    ]);

    return NextResponse.json({
      database: true,
      products: products.length,
      services: services.length,
      abujaAreas: delivery.abujaAreas.length,
    });
  } catch (error) {
    console.error("GET /api/admin/system failed:", error);
    return NextResponse.json(
      { error: "Could not load system state." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isStoreAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const csrfError = assertSameOriginJson(request);
    if (csrfError) {
      return NextResponse.json({ error: csrfError }, { status: 403 });
    }

    let body: { action?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }

    if (body.action === "seed-catalogue") {
      if (!isDatabaseConfigured()) {
        return NextResponse.json(
          { error: "DATABASE_URL is not connected." },
          { status: 503 },
        );
      }

      const before = await readProducts();
      const beforeCount = before.length;

      // Store readers seed missing catalogue rows when empty/partial.
      const [products, services, delivery] = await Promise.all([
        readProducts(),
        readServices(),
        readDeliverySettings(),
      ]);
      await readAvailability();

      const created = Math.max(0, products.length - beforeCount);

      revalidatePath("/shop");
      revalidatePath("/admin");
      revalidatePath("/admin/products");
      revalidatePath("/admin/services");
      revalidatePath("/admin/delivery");

      return NextResponse.json({
        ok: true,
        created,
        products: products.length,
        services: services.length,
        abujaAreas: delivery.abujaAreas.length,
      });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/admin/system failed:", error);
    return NextResponse.json({ error: "System action failed." }, { status: 500 });
  }
}
