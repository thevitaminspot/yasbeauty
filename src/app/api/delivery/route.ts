import { NextResponse } from "next/server";
import { getCachedDeliverySettings } from "@/lib/delivery-store";

export async function GET() {
  const settings = await getCachedDeliverySettings();
  return NextResponse.json(settings, {
    headers: {
      "Cache-Control":
        "public, max-age=0, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
