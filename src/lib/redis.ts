import "server-only";
import { Redis } from "@upstash/redis";

let cachedRedis: Redis | null | undefined;

function getRedis(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;

  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();

  if (!url || !token) {
    cachedRedis = null;
    return null;
  }

  try {
    cachedRedis = new Redis({ url, token });
  } catch {
    cachedRedis = null;
  }
  return cachedRedis;
}

/** Safe JSON read from Redis; returns null if unconfigured, missing, or unreachable. */
export async function redisGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const value = await redis.get<T>(key);
    return value ?? null;
  } catch {
    return null;
  }
}

/** Safe JSON write with TTL in seconds; never throws if Redis is down. */
export async function redisSet(
  key: string,
  value: unknown,
  exSeconds: number,
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: Math.max(1, Math.round(exSeconds)) });
  } catch {
    // Ignore cache write failures so requests never fail.
  }
}

/** Safe delete for one or more Redis keys. */
export async function redisDel(...keys: string[]): Promise<void> {
  const redis = getRedis();
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch {
    // Ignore cache invalidation failures; TTLs bound staleness.
  }
}

/**
 * Atomic SET NX EX lock/dedup guard.
 * Returns true if this caller acquired the key (or if Redis is unconfigured/unreachable so
 * processing can continue safely via database idempotency), and false if already claimed.
 */
export async function redisAcquireOnce(
  key: string,
  exSeconds: number,
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return true;
  try {
    const result = await redis.set(key, "1", {
      nx: true,
      ex: Math.max(1, Math.round(exSeconds)),
    });
    return result === "OK";
  } catch {
    return true;
  }
}
