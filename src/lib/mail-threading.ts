import "server-only";
import { createHash, randomBytes } from "crypto";
import { and, asc, eq, ilike, inArray, ne, or } from "drizzle-orm";
import { getDb } from "@/db";
import { mailMessages, type MailDirection, type MailFolder } from "@/db/schema";
import type { MailAttachment } from "@/lib/mail-attachments";
import {
  formatMessageId,
  normalizeMessageId,
  parseMessageIds,
  readMailHeader,
} from "@/lib/mail-resend";
import { extractEmail, getMailDomain } from "@/lib/mailboxes";

export function normalizeSubject(subject: string) {
  return subject
    .toLowerCase()
    .replace(/^(re|fwd|fw):\s*/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function createOutboundMessageId() {
  const id = randomBytes(12).toString("hex");
  return `${id}@${getMailDomain()}`;
}

export function headerValue(headers: unknown, key: string): string | null {
  if (!headers || typeof headers !== "object") return null;
  const record = headers as Record<string, unknown>;
  const direct =
    record[key] ??
    record[key.toLowerCase()] ??
    record[
      key.replace(
        /(^|-)(\w)/g,
        (_, p: string, c: string) => (p ? "-" : "") + c.toUpperCase(),
      )
    ];

  if (typeof direct === "string") return direct;
  if (Array.isArray(direct)) {
    const parts = direct.filter(
      (value): value is string => typeof value === "string",
    );
    return parts.length > 0 ? parts.join(" ") : null;
  }
  return readMailHeader(headers, key);
}

export function collectRelatedIds(options: {
  messageId?: string | null;
  inReplyTo?: string | null;
  references?: string | null;
  headers?: unknown;
}) {
  const refs =
    options.references ||
    headerValue(options.headers, "references") ||
    headerValue(options.headers, "References");
  const inReplyTo =
    options.inReplyTo ||
    headerValue(options.headers, "in-reply-to") ||
    headerValue(options.headers, "In-Reply-To");

  return [
    ...parseMessageIds(options.messageId),
    ...parseMessageIds(inReplyTo),
    ...parseMessageIds(refs),
  ];
}

function participantsOf(message: {
  fromAddress: string;
  toAddresses: string[];
}) {
  return new Set(
    [message.fromAddress, ...message.toAddresses]
      .map(extractEmail)
      .filter(Boolean),
  );
}

function participantsOverlap(a: Set<string>, b: Set<string>) {
  for (const value of a) {
    if (b.has(value)) return true;
  }
  return false;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function lookupThreadKeyByMessageIds(messageIds: string[]) {
  if (messageIds.length === 0) return null;

  const db = getDb();
  const [match] = await db
    .select({ threadKey: mailMessages.threadKey })
    .from(mailMessages)
    .where(
      or(
        inArray(mailMessages.messageId, messageIds),
        inArray(mailMessages.threadKey, messageIds),
      ),
    )
    .orderBy(asc(mailMessages.createdAt))
    .limit(1);

  return match?.threadKey ?? null;
}

export async function lookupThreadKeyBySubject(options: {
  mailbox: string;
  subject: string;
  fromAddress: string;
  toAddresses: string[];
}) {
  const subjectKey = normalizeSubject(options.subject);
  if (!subjectKey) return null;

  const escaped = escapeLike(subjectKey);
  const db = getDb();
  const candidates = await db
    .select({
      threadKey: mailMessages.threadKey,
      subject: mailMessages.subject,
      fromAddress: mailMessages.fromAddress,
      toAddresses: mailMessages.toAddresses,
    })
    .from(mailMessages)
    .where(
      and(
        eq(mailMessages.mailbox, options.mailbox),
        ne(mailMessages.folder, "TRASH"),
        or(
          ilike(mailMessages.subject, escaped),
          ilike(mailMessages.subject, `Re: ${escaped}%`),
        ),
      ),
    )
    .orderBy(asc(mailMessages.createdAt))
    .limit(25);

  const incoming = new Set(
    [options.fromAddress, ...options.toAddresses]
      .map(extractEmail)
      .filter(Boolean),
  );

  for (const candidate of candidates) {
    if (normalizeSubject(candidate.subject) !== subjectKey) continue;
    if (!participantsOverlap(incoming, participantsOf(candidate))) continue;
    return candidate.threadKey;
  }

  return null;
}

export function hashThreadKey(options: {
  subject: string;
  fromAddress: string;
  toAddresses: string[];
}) {
  const subjectKey = normalizeSubject(options.subject);
  const participants = [options.fromAddress, ...options.toAddresses]
    .map(extractEmail)
    .filter(Boolean)
    .sort()
    .join(",");

  return createHash("sha256")
    .update(`${subjectKey}|${participants}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Gmail-style thread resolution on ingest:
 * 1) Indexed In-Reply-To / References Message-ID lookup
 * 2) Same normalized subject + overlapping participants
 * 3) Deterministic subject+participants hash
 */
export async function resolveConversationThreadKey(options: {
  mailbox: string;
  messageId?: string | null;
  inReplyTo?: string | null;
  references?: string | null;
  headers?: unknown;
  subject: string;
  fromAddress: string;
  toAddresses: string[];
}) {
  const relatedIds = collectRelatedIds(options);
  const byId = await lookupThreadKeyByMessageIds(relatedIds);
  if (byId) return byId;

  const bySubject = await lookupThreadKeyBySubject({
    mailbox: options.mailbox,
    subject: options.subject,
    fromAddress: options.fromAddress,
    toAddresses: options.toAddresses,
  });
  if (bySubject) return bySubject;

  return hashThreadKey({
    subject: options.subject,
    fromAddress: options.fromAddress,
    toAddresses: options.toAddresses,
  });
}

type ConversationRow = {
  id: string;
  mailbox: string;
  direction: MailDirection;
  folder: MailFolder;
  fromAddress: string;
  toAddresses: string[];
  ccAddresses: string[];
  subject: string;
  textBody: string | null;
  htmlBody: string | null;
  hasAttachments: boolean;
  attachments: MailAttachment[] | null;
  createdAt: Date;
  readAt: Date | null;
  starred: boolean;
  threadKey: string;
  messageId: string | null;
  rawHeaders: Record<string, string> | null;
};

const conversationSelect = {
  id: mailMessages.id,
  mailbox: mailMessages.mailbox,
  direction: mailMessages.direction,
  folder: mailMessages.folder,
  fromAddress: mailMessages.fromAddress,
  toAddresses: mailMessages.toAddresses,
  ccAddresses: mailMessages.ccAddresses,
  subject: mailMessages.subject,
  textBody: mailMessages.textBody,
  htmlBody: mailMessages.htmlBody,
  hasAttachments: mailMessages.hasAttachments,
  attachments: mailMessages.attachments,
  createdAt: mailMessages.createdAt,
  readAt: mailMessages.readAt,
  starred: mailMessages.starred,
  threadKey: mailMessages.threadKey,
  messageId: mailMessages.messageId,
  rawHeaders: mailMessages.rawHeaders,
};

function mapConversationMessages(messages: ConversationRow[]) {
  return messages.map((message) => ({
    id: message.id,
    direction: message.direction,
    folder: message.folder,
    fromAddress: message.fromAddress,
    toAddresses: message.toAddresses,
    ccAddresses: message.ccAddresses,
    subject: message.subject,
    textBody: message.textBody,
    htmlBody: message.htmlBody,
    hasAttachments: message.hasAttachments,
    attachments: message.attachments,
    createdAt: message.createdAt,
    readAt: message.readAt,
    starred: message.starred,
    threadKey: message.threadKey,
  }));
}

/**
 * Cost-optimized conversation loader:
 * Default path runs ONE indexed threadKey query (never triggers extra ILIKE scans on normal opens).
 * Optional `heal: true` reconciles orphaned threads on demand.
 */
export async function loadConversation(options: {
  mailbox: string;
  seedThreadKey: string;
  seedSubject: string;
  seedFrom: string;
  seedTo: string[];
  heal?: boolean;
}) {
  const db = getDb();
  const byKey = await db
    .select(conversationSelect)
    .from(mailMessages)
    .where(
      and(
        eq(mailMessages.mailbox, options.mailbox),
        eq(mailMessages.threadKey, options.seedThreadKey),
        ne(mailMessages.folder, "TRASH"),
      ),
    )
    .orderBy(asc(mailMessages.createdAt));

  if (!options.heal) {
    return {
      threadKey: options.seedThreadKey,
      messages: mapConversationMessages(byKey),
    };
  }

  const subjectKey = normalizeSubject(options.seedSubject);
  const escaped = subjectKey ? escapeLike(subjectKey) : "";
  const seedParticipants = new Set(
    [options.seedFrom, ...options.seedTo].map(extractEmail).filter(Boolean),
  );

  const related = await db
    .select(conversationSelect)
    .from(mailMessages)
    .where(
      and(
        eq(mailMessages.mailbox, options.mailbox),
        ne(mailMessages.folder, "TRASH"),
        subjectKey
          ? or(
              eq(mailMessages.threadKey, options.seedThreadKey),
              ilike(mailMessages.subject, escaped),
              ilike(mailMessages.subject, `Re: ${escaped}`),
            )
          : eq(mailMessages.threadKey, options.seedThreadKey),
      ),
    )
    .orderBy(asc(mailMessages.createdAt))
    .limit(80);

  let messages = related.filter((message) => {
    if (message.threadKey === options.seedThreadKey) return true;
    if (normalizeSubject(message.subject) !== subjectKey) return false;
    return participantsOverlap(seedParticipants, participantsOf(message));
  });

  const canonical = messages[0]?.threadKey || options.seedThreadKey;
  const orphanIds = messages
    .filter((message) => message.threadKey !== canonical)
    .map((message) => message.id);

  if (orphanIds.length > 0) {
    await db
      .update(mailMessages)
      .set({ threadKey: canonical })
      .where(inArray(mailMessages.id, orphanIds));
    messages = messages.map((message) =>
      orphanIds.includes(message.id)
        ? { ...message, threadKey: canonical }
        : message,
    );
  }

  return {
    threadKey: canonical,
    messages: mapConversationMessages(messages),
  };
}

export function buildReplyHeadersFromParent(options: {
  parentMessageId: string | null | undefined;
  parentHeaders?: unknown;
}) {
  const headerMessageId =
    headerValue(options.parentHeaders, "message-id") ||
    headerValue(options.parentHeaders, "Message-ID");
  const parentMessageId =
    normalizeMessageId(headerMessageId) ||
    normalizeMessageId(options.parentMessageId);
  if (!parentMessageId) return undefined;

  const existingReferences =
    headerValue(options.parentHeaders, "references") ||
    headerValue(options.parentHeaders, "References");
  const parentInReplyTo =
    headerValue(options.parentHeaders, "in-reply-to") ||
    headerValue(options.parentHeaders, "In-Reply-To");

  const refs = [
    ...parseMessageIds(existingReferences),
    ...parseMessageIds(parentInReplyTo),
    parentMessageId,
  ];
  const unique = [...new Set(refs)];

  return {
    "In-Reply-To": formatMessageId(parentMessageId),
    References: unique.map(formatMessageId).join(" "),
  };
}
