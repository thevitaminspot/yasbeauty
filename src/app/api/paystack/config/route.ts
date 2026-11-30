import { NextResponse } from "next/server";
import { getPaystackPublicKey, isPaystackConfigured } from "@/lib/paystack";

export async function GET() {
  return NextResponse.json(
    {
      enabled: isPaystackConfigured(),
      publicKey: getPaystackPublicKey() ?? null,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
