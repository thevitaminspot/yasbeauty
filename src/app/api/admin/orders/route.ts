import { NextResponse } from "next/server";
import { isStoreAdmin } from "@/lib/store-admin";
import { readOrders } from "@/lib/orders-store";

export async function GET() {
  if (!(await isStoreAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const orders = await readOrders(50);
  return NextResponse.json(
    { orders },
    { headers: { "Cache-Control": "private, no-store, max-age=0" } },
  );
}
