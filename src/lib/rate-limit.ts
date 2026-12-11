import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

type Bucket = {
  count: number;
  resetAt: number;
};

type Store = Map<string, Bucket>;

const MAX_STORE_ENTRIES = 10_000;

function getStore(): Store {
  const g = globalThis as typeof globalThis & { __yasRateLimit?: Store };
  if (!g.__yasRateLimit) g.__yasRateLimit = new Map();
  return g.__yasRateLimit;
}

function pruneStore(store: Store, now: number) {
  if (store.size < 250) return;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  while (store.size >= MAX_STORE_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

/**
 * Best-effort client IP. Prefers platform-managed headers (`x-vercel-forwarded-for`,
 * `x-real-ip`) over client-prependable `x-forwarded-for`.
 */
export function clientIpFromHeaders(headerStore: Headers): string {
  const vercel = headerStore.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;
  const real = headerStore.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

export function clientIp(request: Request): string {
  return clientIpFromHeaders(request.headers);
}

export type RateLimitResult = {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

function envInt(name: string, fallback: number) {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/** Per-IP limits for abuse-prone write paths. Override via env for tests. */
export const RATE_LIMITS = {
  booking: {
    limit: envInt("RATE_LIMIT_BOOKING", 8),
    windowMs: envInt("RATE_LIMIT_BOOKING_WINDOW_MS", 10 * 60 * 1000),
  },
  contact: {
    limit: envInt("RATE_LIMIT_CONTACT", 6),
    windowMs: envInt("RATE_LIMIT_CONTACT_WINDOW_MS", 10 * 60 * 1000),
  },
  checkout: {
    limit: envInt("RATE_LIMIT_CHECKOUT", 15),
    windowMs: envInt("RATE_LIMIT_CHECKOUT_WINDOW_MS", 10 * 60 * 1000),
  },
  verify: {
    limit: envInt("RATE_LIMIT_VERIFY", 40),
    windowMs: envInt("RATE_LIMIT_VERIFY_WINDOW_MS", 10 * 60 * 1000),
  },
  webhook: {
    limit: envInt("RATE_LIMIT_WEBHOOK", 180),
    windowMs: envInt("RATE_LIMIT_WEBHOOK_WINDOW_MS", 60 * 1000),
  },
  webhookReject: {
    limit: envInt("RATE_LIMIT_WEBHOOK_REJECT", 30),
    windowMs: envInt("RATE_LIMIT_WEBHOOK_REJECT_WINDOW_MS", 60 * 1000),
  },
  mailSend: {
    limit: envInt("RATE_LIMIT_MAIL_SEND", 25),
    windowMs: envInt("RATE_LIMIT_MAIL_SEND_WINDOW_MS", 10 * 60 * 1000),
  },
  mailMutate: {
    limit: envInt("RATE_LIMIT_MAIL_MUTATE", 120),
    windowMs: envInt("RATE_LIMIT_MAIL_MUTATE_WINDOW_MS", 60 * 1000),
  },
} as const;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

function upstashConfigured() {
  // Match Redis.fromEnv(): UPSTASH_* with KV_REST_API_* fallbacks (Vercel Storage).
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  return Boolean(url && token);
}

const upstashLimiters = new Map<RateLimitBucket, Ratelimit>();

function getUpstashLimiter(bucket: RateLimitBucket): Ratelimit | null {
  if (!upstashConfigured()) return null;
  const cached = upstashLimiters.get(bucket);
  if (cached) return cached;

  const cfg = RATE_LIMITS[bucket];
  const windowSec = Math.max(1, Math.ceil(cfg.windowMs / 1000));
  const prefix =
    process.env.RATE_LIMIT_PREFIX?.trim() ||
    `yasbeauty:${process.env.NEON_BRANCH ?? "local"}`;

  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(cfg.limit, `${windowSec} s`),
    prefix: `${prefix}:${bucket}`,
    timeout: 1_000,
    analytics: false,
  });
  upstashLimiters.set(bucket, limiter);
  return limiter;
}

/**
 * Fixed-window counter per key (typically `bucket:ip`).
 * Bounded in-memory store — used when Upstash is not configured.
 */
export function checkRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): RateLimitResult {
  const store = getStore();
  const now = Date.now();
  pruneStore(store, now);

  let bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    store.set(key, bucket);
  }
  bucket.count += 1;
  return {
    ok: bucket.count <= limit,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

async function checkRateLimitAsync(
  bucket: RateLimitBucket,
  identity: string,
): Promise<RateLimitResult> {
  const cfg = RATE_LIMITS[bucket];
  const limiter = getUpstashLimiter(bucket);
  if (!limiter) {
    return checkRateLimit(`${bucket}:${identity}`, cfg);
  }

  try {
    const result = await limiter.limit(identity);
    if (result.reason === "timeout") {
      console.error("[rate-limit] Upstash timed out — falling back to memory");
      return checkRateLimit(`${bucket}:${identity}`, cfg);
    }
    return {
      ok: result.success,
      limit: result.limit,
      remaining: result.remaining,
      resetAt: result.reset,
    };
  } catch (error) {
    console.error("[rate-limit] Upstash failed — falling back to memory", error);
    return checkRateLimit(`${bucket}:${identity}`, cfg);
  }
}

export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.ok) {
    headers["Retry-After"] = String(
      Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000)),
    );
  }
  return headers;
}

export function rateLimitedJson(result: RateLimitResult) {
  return NextResponse.json(
    { error: "Too many requests. Please try again shortly." },
    { status: 429, headers: rateLimitHeaders(result) },
  );
}

export function enforceRateLimit(
  request: Request,
  bucket: RateLimitBucket,
) {
  const cfg = RATE_LIMITS[bucket];
  // Sync path for routes that cannot await yet — memory only.
  // Prefer enforceRateLimitAsync when Upstash is connected.
  if (upstashConfigured()) {
    // Fire-and-forget sync callers still get memory limits; async callers
    // should use enforceRateLimitAsync for shared Redis counters.
    const result = checkRateLimit(`${bucket}:${clientIp(request)}`, cfg);
    if (result.ok) return null;
    return rateLimitedJson(result);
  }
  const result = checkRateLimit(`${bucket}:${clientIp(request)}`, cfg);
  if (result.ok) return null;
  return rateLimitedJson(result);
}

/** Shared Redis (Upstash) when configured; otherwise in-memory. */
export async function enforceRateLimitAsync(
  request: Request,
  bucket: RateLimitBucket,
) {
  const result = await checkRateLimitAsync(bucket, clientIp(request));
  if (result.ok) return null;
  return rateLimitedJson(result);
}

/** Shared Redis (Upstash) when configured, keyed by an explicit identity (e.g. user email or IP). */
export async function enforceRateLimitForIdentity(
  bucket: RateLimitBucket,
  identity: string,
) {
  const result = await checkRateLimitAsync(bucket, identity);
  if (result.ok) return null;
  return rateLimitedJson(result);
}

/** For server actions (no Request object). */
export function enforceRateLimitFromHeaders(
  headerStore: Headers,
  bucket: RateLimitBucket,
): { ok: true } | { ok: false; error: string } {
  const cfg = RATE_LIMITS[bucket];
  const result = checkRateLimit(
    `${bucket}:${clientIpFromHeaders(headerStore)}`,
    cfg,
  );
  if (result.ok) return { ok: true };
  return {
    ok: false,
    error: "Too many requests. Please try again shortly.",
  };
}

export async function enforceRateLimitFromHeadersAsync(
  headerStore: Headers,
  bucket: RateLimitBucket,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const result = await checkRateLimitAsync(
    bucket,
    clientIpFromHeaders(headerStore),
  );
  if (result.ok) return { ok: true };
  return {
    ok: false,
    error: "Too many requests. Please try again shortly.",
  };
}

/** Test helper — clears in-memory counters. */
export function resetRateLimitStoreForTests() {
  getStore().clear();
}

export function isUpstashRateLimitEnabled() {
  return upstashConfigured();
}
