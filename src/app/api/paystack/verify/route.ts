import { NextResponse } from "next/server";
import { fulfillBookingDeposit } from "@/lib/paystack-fulfill-booking";
import { fulfillPaidPaystackOrder } from "@/lib/paystack-fulfill";
import {
  isPaystackConfigured,
  paystackRequest,
  type PaystackVerifyResponse,
} from "@/lib/paystack";
import { enforceRateLimitAsync } from "@/lib/rate-limit";

const PAYSTACK_REF_RE = /^[A-Za-z0-9._-]{4,128}$/;
const NO_STORE_HEADERS = { "Cache-Control": "private, no-store, max-age=0" };

export async function GET(request: Request) {
  const limited = await enforceRateLimitAsync(request, "verify");
  if (limited) return limited;

  if (!isPaystackConfigured()) {
    return NextResponse.json(
      { error: "Payment verification isn't available right now." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim() ?? "";
  if (!PAYSTACK_REF_RE.test(reference)) {
    return NextResponse.json(
      { error: "Invalid payment reference" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await paystackRequest<PaystackVerifyResponse>(
      `/transaction/verify/${encodeURIComponent(reference)}`,
    );

    if (!result.status || !result.data) {
      return NextResponse.json(
        { error: "Payment verification failed." },
        { status: 400 },
      );
    }

    const meta = (result.data.metadata ?? {}) as Record<string, unknown>;
    const kind = String(meta.kind ?? "");
    const payStatus = result.data.status;
    let trackingToken: string | undefined;

    if (payStatus === "success") {
      if (kind === "booking_deposit") {
        const fulfilled = await fulfillBookingDeposit({
          reference: result.data.reference,
          amount: result.data.amount,
          currency: result.data.currency,
          metadata: meta,
        });
        if (!fulfilled.ok) {
          return NextResponse.json(
            {
              status: "failed",
              reference: result.data.reference,
              error: fulfilled.reason ?? "Deposit verification failed.",
            },
            { status: 400 },
          );
        }
      } else {
        const fulfilled = await fulfillPaidPaystackOrder({
          reference: result.data.reference,
          status: result.data.status,
          amount: result.data.amount,
          currency: result.data.currency,
          email: result.data.customer.email,
        });
        if (!fulfilled.ok) {
          return NextResponse.json(
            {
              status: "failed",
              reference: result.data.reference,
              error: fulfilled.reason ?? "Order verification failed.",
            },
            { status: 400 },
          );
        }
        trackingToken = fulfilled.accessToken;
      }
    }

    return NextResponse.json(
      {
        status: payStatus,
        reference: result.data.reference,
        trackingToken,
        amount: result.data.amount,
        currency: result.data.currency,
        kind: kind === "booking_deposit" ? "booking_deposit" : "order",
        bookingId:
          kind === "booking_deposit"
            ? String(meta.booking_id ?? "")
            : undefined,
        ...(payStatus !== "success"
          ? {
              error:
                payStatus === "abandoned"
                  ? "Payment was abandoned before completion."
                  : payStatus === "failed"
                    ? "Payment was not successful."
                    : payStatus === "reversed"
                      ? "Payment was reversed."
                      : undefined,
            }
          : {}),
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("[paystack] verify failed:", error);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
