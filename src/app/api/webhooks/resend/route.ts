import { eq } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { mailMessages } from "@/db/schema";
import { resendInboundAttachments } from "@/lib/mail-attachments";
import { invalidateMailCounts } from "@/lib/mail-counts";
import {
  extractEmail,
  fetchReceivedEmail,
  normalizeMessageId,
  pickMailboxFromRecipients,
  verifyResendWebhook,
} from "@/lib/mail-resend";
import { headerValue, resolveConversationThreadKey } from "@/lib/mail-threading";
import {
  buildMailSnippet,
  capMailBodies,
  compactThreadingHeaders,
} from "@/lib/mailboxes";
import {
  clientIpFromHeaders,
  enforceRateLimitForIdentity,
} from "@/lib/rate-limit";
import { redisAcquireOnce, redisDel } from "@/lib/redis";

type ResendEvent = {
  type: string;
  data?: {
    email_id?: string;
    from?: string;
    to?: string[];
    cc?: string[];
    subject?: string;
    message_id?: string;
  };
};

export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const volumeLimited = await enforceRateLimitForIdentity(
    "webhook",
    `mail:wh:ip:${ip}`,
  );
  if (volumeLimited) return volumeLimited;

  const payload = await request.text();

  try {
    verifyResendWebhook({ payload, headers: request.headers });
  } catch (error) {
    const rejectLimited = await enforceRateLimitForIdentity(
      "webhookReject",
      `mail:wh:bad:${ip}`,
    );
    if (rejectLimited) return rejectLimited;
    console.error("[webhook:resend] verification failed:", error);
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: ResendEvent;
  try {
    event = JSON.parse(payload) as ResendEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  // Fast exit before waking Neon for non-ingest events (delivered, opened, clicked, etc.).
  if (event.type === "email.sent") {
    const emailId = event.data?.email_id;
    const messageId = normalizeMessageId(event.data?.message_id);
    // Zero extra Resend GET calls: only backfill when Resend already included message_id in the webhook.
    if (!emailId || !messageId || !isDatabaseConfigured()) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const db = getDb();
    const updated = await db
      .update(mailMessages)
      .set({ messageId, updatedAt: new Date() })
      .where(eq(mailMessages.resendId, emailId))
      .returning({ id: mailMessages.id });
    return NextResponse.json({ ok: true, updated: updated.length });
  }

  if (event.type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const emailId = event.data?.email_id;
  if (!emailId) {
    return NextResponse.json({ error: "Missing email_id." }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 },
    );
  }

  // Redis dedup guard stops Resend retries BEFORE hitting Neon or Resend receiving.get.
  const dedupKey = `yba:mail:wh:recv:${emailId}`;
  const acquired = await redisAcquireOnce(dedupKey, 3600);
  if (!acquired) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: mailMessages.id })
      .from(mailMessages)
      .where(eq(mailMessages.resendId, emailId))
      .limit(1);
    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    // One Resend API call. Attachment bytes remain at Resend until a user downloads.
    const received = await fetchReceivedEmail(emailId);
    if (!received) {
      await redisDel(dedupKey);
      return NextResponse.json(
        { error: "Email body not found." },
        { status: 502 },
      );
    }

    const toAddresses = (received.to ?? event.data?.to ?? []).map(extractEmail);
    const ccAddresses = (received.cc ?? event.data?.cc ?? []).map(extractEmail);
    const fromAddress = extractEmail(received.from ?? event.data?.from ?? "");
    const subject = received.subject ?? event.data?.subject ?? "(no subject)";
    const messageId =
      normalizeMessageId(received.message_id ?? event.data?.message_id) ??
      emailId;

    const headers = received.headers;
    const inReplyTo =
      headerValue(headers, "in-reply-to") ||
      headerValue(headers, "In-Reply-To");
    const references =
      headerValue(headers, "references") || headerValue(headers, "References");

    const receivedFor =
      "received_for" in received && Array.isArray(received.received_for)
        ? received.received_for.filter(
            (item): item is string => typeof item === "string",
          )
        : [];

    const mailbox = pickMailboxFromRecipients([
      ...toAddresses,
      ...ccAddresses,
      ...receivedFor,
    ]);

    const threadKey = await resolveConversationThreadKey({
      mailbox,
      messageId,
      inReplyTo,
      references,
      headers,
      subject,
      fromAddress,
      toAddresses,
    });

    const attachments = resendInboundAttachments(
      emailId,
      received.attachments ?? [],
    );

    const { textBody, htmlBody } = capMailBodies({
      text: received.text ?? null,
      html: received.html ?? null,
    });
    const snippet =
      buildMailSnippet(textBody, htmlBody) ||
      (attachments.length > 0
        ? `${attachments.length} attachment(s)`
        : null);

    await db.insert(mailMessages).values({
      mailbox,
      direction: "INBOUND",
      folder: "INBOX",
      resendId: emailId,
      messageId,
      threadKey,
      fromAddress: fromAddress || "unknown",
      toAddresses: toAddresses.length > 0 ? toAddresses : ["unknown"],
      ccAddresses,
      subject,
      snippet,
      textBody,
      htmlBody,
      hasAttachments: attachments.length > 0,
      attachments: attachments.length > 0 ? attachments : null,
      rawHeaders: compactThreadingHeaders(headers) ?? null,
    });

    after(() => invalidateMailCounts(mailbox));

    return NextResponse.json({
      ok: true,
      mailbox,
      attachments: attachments.length,
    });
  } catch (error) {
    // Release dedup lock so Resend's retry can succeed if Neon/Resend had a transient hiccup.
    await redisDel(dedupKey);
    console.error("[webhook:resend] ingest failed:", error);
    return NextResponse.json(
      { error: "Failed to process inbound email." },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "Resend inbound webmail webhook. POST signed Resend events only.",
    url: "/api/webhooks/resend",
  });
}
