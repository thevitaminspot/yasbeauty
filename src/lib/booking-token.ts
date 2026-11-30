import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  const value = email.trim();
  return value.length >= 5 && value.length <= 254 && EMAIL_RE.test(value);
}

function getSigningSecret(): string {
  const secret =
    process.env.BOOKING_TOKEN_SECRET?.trim() ||
    process.env.PAYSTACK_SECRET_KEY?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Booking token signing secret is not configured.");
  }
  return "local-dev-booking-token-secret";
}

/**
 * Signs a short-lived booking ownership token (24h) so guest bookers can
 * initialize their own Paystack deposit without exposing an IDOR.
 */
export function signBookingToken(bookingId: string, ttlSeconds = 86_400): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${bookingId}.${exp}`;
  const sig = createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${exp}.${sig}`;
}

export function verifyBookingToken(
  bookingId: string,
  token: string | null | undefined,
): boolean {
  if (!bookingId || !token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expStr = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${bookingId}.${exp}`;
  const expected = createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * CSRF protection for mutating Route Handlers: requires `application/json`
 * and checks that browser `Origin` matches the request host when present.
 */
export function assertSameOriginJson(request: Request): string | null {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return "Content-Type must be application/json.";
  }

  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase().trim();
  if (fetchSite === "cross-site") {
    return "Cross-origin request rejected.";
  }

  const origin = request.headers.get("origin");
  if (!origin) return null;

  try {
    const originUrl = new URL(origin);
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const host =
      forwardedHost ||
      request.headers.get("host")?.trim() ||
      new URL(request.url).host;
    if (originUrl.host.toLowerCase() !== host.toLowerCase()) {
      return "Cross-origin request rejected.";
    }
  } catch {
    return "Invalid request origin.";
  }

  return null;
}
