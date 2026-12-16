import "server-only";
import { sendOrderEmails } from "@/lib/mail";
import {
  confirmPendingOrder,
  ensureOrderAccessToken,
} from "@/lib/orders-store";
import { decrementStock } from "@/lib/products-store";

/**
 * Atomically confirms a server-created pending order after Paystack reports
 * `status === "success"`, strictly checking that paid amount and currency
 * match the server-calculated order total. Never trusts Paystack metadata.
 */
export async function fulfillPaidPaystackOrder(input: {
  reference: string;
  status: string;
  amount: number;
  currency: string;
  email: string;
}): Promise<{
  ok: boolean;
  created: boolean;
  accessToken?: string;
  reason?: string;
}> {
  if (input.status !== "success") {
    return { ok: false, created: false, reason: "Charge not successful." };
  }

  const confirmed = await confirmPendingOrder({
    reference: input.reference,
    paidAmount: input.amount,
    currency: input.currency,
  });

  if (!confirmed.ok || !confirmed.order) {
    console.warn(
      "[paystack] order fulfillment rejected:",
      input.reference,
      confirmed.reason,
    );
    return {
      ok: false,
      created: false,
      reason: confirmed.reason ?? "Order verification failed.",
    };
  }

  const accessToken = await ensureOrderAccessToken(confirmed.order);
  const orderWithToken = { ...confirmed.order, accessToken };

  if (confirmed.transitioned) {
    if (confirmed.order.items.length > 0) {
      await decrementStock(
        confirmed.order.items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
        })),
      );
    }

    try {
      await sendOrderEmails(orderWithToken);
    } catch (err) {
      console.error("[mail] order notify failed:", err);
    }
  }

  return { ok: true, created: confirmed.transitioned, accessToken };
}
