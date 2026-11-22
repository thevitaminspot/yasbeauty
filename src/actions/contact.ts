"use server";

import { headers } from "next/headers";
import { isValidEmail } from "@/lib/booking-token";
import { appendMessage } from "@/lib/messages-store";
import { enforceRateLimitFromHeadersAsync } from "@/lib/rate-limit";

export async function submitContact(input: {
  name: string;
  email: string;
  phone?: string;
  message: string;
}) {
  const rate = await enforceRateLimitFromHeadersAsync(await headers(), "contact");
  if (!rate.ok) return { error: rate.error };

  const name =
    typeof input.name === "string" ? input.name.trim().slice(0, 120) : "";
  const email =
    typeof input.email === "string" ? input.email.trim().slice(0, 254) : "";
  const phone =
    typeof input.phone === "string" ? input.phone.trim().slice(0, 40) : "";
  const message =
    typeof input.message === "string"
      ? input.message.trim().slice(0, 4000)
      : "";

  if (name.length < 2) {
    return { error: "Enter your name." };
  }
  if (!isValidEmail(email)) {
    return { error: "Enter a valid email." };
  }
  if (message.length < 12) {
    return { error: "Write a little more so we know how to help." };
  }

  await appendMessage({ name, email, phone, message });
  return { ok: true as const };
}
