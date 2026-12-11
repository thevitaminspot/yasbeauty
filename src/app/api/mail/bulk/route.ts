import { and, eq, inArray, or, type SQL } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { getDb } from "@/db";
import { mailMessages, type MailFolder } from "@/db/schema";
import { hasMailboxAccess, requireMailMutation } from "@/lib/mail-access";
import { invalidateMailCounts } from "@/lib/mail-counts";
import { enforceRateLimitForIdentity } from "@/lib/rate-limit";

const FOLDERS = new Set(["INBOX", "SENT", "DRAFTS", "ARCHIVE", "TRASH"]);

export async function POST(request: Request) {
  const auth = await requireMailMutation(request);
  if (!auth.ok) return auth.response;

  const limited = await enforceRateLimitForIdentity("mailMutate", auth.user.email);
  if (limited) return limited;

  let body: {
    ids?: string[];
    threadKeys?: string[];
    mailbox?: string;
    action?:
      | "archive"
      | "trash"
      | "inbox"
      | "delete"
      | "read"
      | "unread"
      | "star"
      | "unstar";
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const mailbox = body.mailbox || auth.mailboxes[0]?.localPart || "";
  if (!mailbox || !hasMailboxAccess(auth.mailboxes, mailbox)) {
    return NextResponse.json(
      { error: "Mailbox not available." },
      { status: 403 },
    );
  }

  const ids = (body.ids || []).filter(Boolean).slice(0, 100);
  const threadKeys = (body.threadKeys || []).filter(Boolean).slice(0, 100);
  if (ids.length === 0 && threadKeys.length === 0) {
    return NextResponse.json({ error: "Nothing selected." }, { status: 400 });
  }

  const action = body.action;
  if (!action) {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }

  const targetMatch = or(
    ids.length ? inArray(mailMessages.id, ids) : undefined,
    threadKeys.length ? inArray(mailMessages.threadKey, threadKeys) : undefined,
  );
  const baseWhere: SQL[] = [eq(mailMessages.mailbox, mailbox)];
  if (targetMatch) baseWhere.push(targetMatch);

  const db = getDb();

  if (action === "delete") {
    const deleted = await db
      .delete(mailMessages)
      .where(and(...baseWhere, eq(mailMessages.folder, "TRASH")))
      .returning({ id: mailMessages.id });
    after(() => invalidateMailCounts(mailbox));
    return NextResponse.json({ ok: true, count: deleted.length });
  }

  const data: {
    folder?: MailFolder;
    readAt?: Date | null;
    starred?: boolean;
    updatedAt?: Date;
  } = { updatedAt: new Date() };

  switch (action) {
    case "archive":
      data.folder = "ARCHIVE";
      break;
    case "trash":
      data.folder = "TRASH";
      break;
    case "inbox":
      data.folder = "INBOX";
      break;
    case "read":
      data.readAt = new Date();
      break;
    case "unread":
      data.readAt = null;
      break;
    case "star":
      data.starred = true;
      break;
    case "unstar":
      data.starred = false;
      break;
    default:
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  if (data.folder && !FOLDERS.has(data.folder)) {
    return NextResponse.json({ error: "Invalid folder." }, { status: 400 });
  }

  // Keep Sent/Drafts out of Archive/Inbox when acting on mixed threads.
  if (action === "archive" || action === "inbox") {
    baseWhere.push(inArray(mailMessages.folder, ["INBOX", "ARCHIVE"]));
  }

  const updated = await db
    .update(mailMessages)
    .set(data)
    .where(and(...baseWhere))
    .returning({ id: mailMessages.id });

  if (action !== "star" && action !== "unstar") {
    after(() => invalidateMailCounts(mailbox));
  }
  return NextResponse.json({ ok: true, count: updated.length });
}
