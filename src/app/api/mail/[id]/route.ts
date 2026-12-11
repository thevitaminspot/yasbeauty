import { and, eq, inArray, isNull } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { getDb } from "@/db";
import { mailMessages, type MailFolder } from "@/db/schema";
import {
  hasMailboxAccess,
  requireMailMutation,
  requireMailSession,
  type AccessibleMailbox,
} from "@/lib/mail-access";
import { invalidateMailCounts } from "@/lib/mail-counts";
import { loadConversation } from "@/lib/mail-threading";
import { buildMailSnippet, capMailBodies } from "@/lib/mailboxes";
import { enforceRateLimitForIdentity } from "@/lib/rate-limit";

type Params = { params: Promise<{ id: string }> };

async function loadOwnedMessage(id: string, mailboxes: AccessibleMailbox[]) {
  const db = getDb();
  const [message] = await db
    .select()
    .from(mailMessages)
    .where(eq(mailMessages.id, id))
    .limit(1);

  if (!message) {
    return { error: NextResponse.json({ error: "Not found." }, { status: 404 }) };
  }
  if (!hasMailboxAccess(mailboxes, message.mailbox)) {
    return { error: NextResponse.json({ error: "Forbidden." }, { status: 403 }) };
  }
  return { message };
}

export async function GET(request: Request, { params }: Params) {
  const auth = await requireMailSession();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const owned = await loadOwnedMessage(id, auth.mailboxes);
  if ("error" in owned && owned.error) return owned.error;
  const message = owned.message!;

  const url = new URL(request.url);
  const forceHeal = url.searchParams.get("heal") === "1";
  const markRead = url.searchParams.get("markRead") !== "0";

  // Drafts only need the single message (skip conversation query).
  if (message.folder === "DRAFTS") {
    return NextResponse.json({ message, thread: [] });
  }

  const conversation = await loadConversation({
    mailbox: message.mailbox,
    seedThreadKey: message.threadKey,
    seedSubject: message.subject,
    seedFrom: message.fromAddress,
    seedTo: message.toAddresses,
    heal: forceHeal,
  });

  if (conversation.threadKey !== message.threadKey) {
    message.threadKey = conversation.threadKey;
  }

  if (markRead) {
    const unreadIds = conversation.messages
      .filter(
        (item) =>
          item.folder === "INBOX" &&
          item.direction === "INBOUND" &&
          !item.readAt,
      )
      .map((item) => item.id);

    // Only write to Neon & bust Redis when at least one message in the thread is actually unread!
    if (unreadIds.length > 0) {
      after(async () => {
        try {
          const db = getDb();
          await db
            .update(mailMessages)
            .set({ readAt: new Date(), updatedAt: new Date() })
            .where(
              and(
                inArray(mailMessages.id, unreadIds),
                isNull(mailMessages.readAt),
              ),
            );
          await invalidateMailCounts(message.mailbox);
        } catch (error) {
          console.error("[mail:mark-read] deferred update failed:", error);
        }
      });

      const now = new Date();
      if (
        message.folder === "INBOX" &&
        message.direction === "INBOUND" &&
        !message.readAt
      ) {
        message.readAt = now;
      }
    }
  }

  return NextResponse.json({
    message,
    thread: conversation.messages,
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireMailMutation(request);
  if (!auth.ok) return auth.response;

  const limited = await enforceRateLimitForIdentity(
    "mailMutate",
    auth.user.email,
  );
  if (limited) return limited;

  const { id } = await params;
  const owned = await loadOwnedMessage(id, auth.mailboxes);
  if ("error" in owned && owned.error) return owned.error;
  const message = owned.message!;

  let body: {
    read?: boolean;
    starred?: boolean;
    folder?: string;
    to?: string | string[];
    subject?: string;
    text?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const data: {
    readAt?: Date | null;
    starred?: boolean;
    folder?: MailFolder;
    toAddresses?: string[];
    subject?: string;
    textBody?: string | null;
    snippet?: string | null;
    updatedAt?: Date;
  } = { updatedAt: new Date() };

  if (typeof body.read === "boolean") {
    data.readAt = body.read ? new Date() : null;
  }
  if (typeof body.starred === "boolean") {
    data.starred = body.starred;
  }
  if (typeof body.folder === "string") {
    const folder = body.folder.toUpperCase();
    if (!["INBOX", "SENT", "DRAFTS", "ARCHIVE", "TRASH"].includes(folder)) {
      return NextResponse.json({ error: "Invalid folder." }, { status: 400 });
    }
    data.folder = folder as MailFolder;
  }
  if (message.folder === "DRAFTS") {
    if (body.subject !== undefined) {
      data.subject = body.subject.trim() || "(no subject)";
    }
    if (body.text !== undefined) {
      const capped = capMailBodies({ text: body.text });
      data.textBody = capped.textBody;
      data.snippet = buildMailSnippet(capped.textBody, null);
    }
    if (body.to !== undefined) {
      data.toAddresses = (Array.isArray(body.to) ? body.to : [body.to || ""])
        .map((value) => String(value).trim().toLowerCase())
        .filter(Boolean);
    }
  }

  const db = getDb();
  const [updated] = await db
    .update(mailMessages)
    .set(data)
    .where(eq(mailMessages.id, id))
    .returning();

  if (data.readAt !== undefined || data.folder !== undefined) {
    after(() => invalidateMailCounts(message.mailbox));
  }

  return NextResponse.json({ ok: true, message: updated });
}

export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireMailMutation(request);
  if (!auth.ok) return auth.response;

  const limited = await enforceRateLimitForIdentity(
    "mailMutate",
    auth.user.email,
  );
  if (limited) return limited;

  const { id } = await params;
  const owned = await loadOwnedMessage(id, auth.mailboxes);
  if ("error" in owned && owned.error) return owned.error;
  const message = owned.message!;

  const { searchParams } = new URL(request.url);
  const permanent = searchParams.get("permanent") === "1";

  const db = getDb();
  if (message.folder === "TRASH" || permanent) {
    await db.delete(mailMessages).where(eq(mailMessages.id, id));
    after(() => invalidateMailCounts(message.mailbox));
    return NextResponse.json({ ok: true, deleted: true });
  }

  const [updated] = await db
    .update(mailMessages)
    .set({ folder: "TRASH", updatedAt: new Date() })
    .where(eq(mailMessages.id, id))
    .returning();
  after(() => invalidateMailCounts(message.mailbox));
  return NextResponse.json({ ok: true, message: updated });
}
