import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { mailboxAssignments, mailboxes as mailboxesTable } from "@/db/schema";
import {
  invalidateMailboxCache,
  requireMailAdminMutation,
} from "@/lib/mail-access";
import { normalizeEmail, normalizeLocalPart } from "@/lib/mailboxes";

export async function POST(request: Request) {
  try {
    const auth = await requireMailAdminMutation(request);
    if (!auth.ok) return auth.response;

    let body: { localPart?: string; userEmail?: string; remove?: boolean };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }

    const localPart = normalizeLocalPart(body.localPart || "");
    const userEmail = normalizeEmail(body.userEmail || "");
    if (!localPart || !userEmail) {
      return NextResponse.json(
        { error: "Mailbox and member email are required." },
        { status: 400 },
      );
    }

    const db = getDb();
    const [mailbox] = await db
      .select({ localPart: mailboxesTable.localPart })
      .from(mailboxesTable)
      .where(eq(mailboxesTable.localPart, localPart))
      .limit(1);

    if (!mailbox) {
      return NextResponse.json({ error: "Mailbox not found." }, { status: 404 });
    }

    if (body.remove) {
      await db
        .delete(mailboxAssignments)
        .where(
          and(
            eq(mailboxAssignments.localPart, localPart),
            eq(mailboxAssignments.userEmail, userEmail),
          ),
        );
      await invalidateMailboxCache(userEmail);
      return NextResponse.json({ ok: true, removed: true });
    }

    await db
      .insert(mailboxAssignments)
      .values({ localPart, userEmail })
      .onConflictDoNothing({
        target: [mailboxAssignments.localPart, mailboxAssignments.userEmail],
      });
    await invalidateMailboxCache(userEmail);

    return NextResponse.json({ ok: true, assigned: true });
  } catch (error) {
    console.error("[mail:boxes:assign] failed:", error);
    return NextResponse.json(
      { error: "Assignment failed. Try again." },
      { status: 500 },
    );
  }
}
