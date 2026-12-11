import "server-only";
import { and, count, eq, isNull, or } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { mailMessages } from "@/db/schema";
import { redisDel, redisGet, redisSet } from "@/lib/redis";

export type FolderCounts = { unread: number; drafts: number; archive: number };

const L1_TTL_MS = 30_000;
const REDIS_TTL_SEC = 5 * 60;

const l1Cache = new Map<string, { expiresAt: number; counts: FolderCounts }>();

function redisCountsKey(mailbox: string) {
  return `yba:mail:counts:${mailbox}`;
}

export async function invalidateMailCounts(mailbox?: string) {
  if (!mailbox) {
    l1Cache.clear();
    return;
  }
  l1Cache.delete(mailbox);
  await redisDel(redisCountsKey(mailbox));
}

/**
 * Two-tier cache (L1 memory + L2 Upstash Redis) so serverless cold starts
 * never wake Neon just to re-count unchanged folder badges.
 */
export async function loadFolderCounts(mailbox: string): Promise<FolderCounts> {
  const now = Date.now();
  const l1 = l1Cache.get(mailbox);
  if (l1 && l1.expiresAt > now) return l1.counts;

  const fromRedis = await redisGet<FolderCounts>(redisCountsKey(mailbox));
  if (fromRedis) {
    l1Cache.set(mailbox, { counts: fromRedis, expiresAt: now + L1_TTL_MS });
    return fromRedis;
  }

  if (!isDatabaseConfigured()) {
    return { unread: 0, drafts: 0, archive: 0 };
  }

  const db = getDb();
  const rows = await db
    .select({
      folder: mailMessages.folder,
      direction: mailMessages.direction,
      count: count(),
    })
    .from(mailMessages)
    .where(
      and(
        eq(mailMessages.mailbox, mailbox),
        or(
          eq(mailMessages.folder, "DRAFTS"),
          eq(mailMessages.folder, "ARCHIVE"),
          and(
            eq(mailMessages.folder, "INBOX"),
            eq(mailMessages.direction, "INBOUND"),
            isNull(mailMessages.readAt),
          ),
        ),
      ),
    )
    .groupBy(mailMessages.folder, mailMessages.direction);

  const counts: FolderCounts = { unread: 0, drafts: 0, archive: 0 };
  for (const row of rows) {
    const n = Number(row.count) || 0;
    if (row.folder === "DRAFTS") counts.drafts += n;
    else if (row.folder === "ARCHIVE") counts.archive += n;
    else if (row.folder === "INBOX" && row.direction === "INBOUND") {
      counts.unread += n;
    }
  }

  l1Cache.set(mailbox, { counts, expiresAt: now + L1_TTL_MS });
  await redisSet(redisCountsKey(mailbox), counts, REDIS_TTL_SEC);
  return counts;
}
