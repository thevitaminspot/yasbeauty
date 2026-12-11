import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { mailboxAssignments, mailboxes as mailboxesTable } from "@/db/schema";
import {
  invalidateAllAdminMailboxCaches,
  invalidateMailboxCache,
  parseMailboxCreate,
  requireMailAdmin,
  requireMailAdminMutation,
  requireMailSession,
} from "@/lib/mail-access";
import { getMailDomain, mailboxAddress, mailboxLabel } from "@/lib/mailboxes";

export async function GET() {
  try {
    const admin = await requireMailAdmin();
    if (admin.ok) {
      const db = getDb();
      const [boxes, assignments] = await Promise.all([
        db
          .select()
          .from(mailboxesTable)
          .orderBy(asc(mailboxesTable.localPart)),
        db
          .select()
          .from(mailboxAssignments)
          .orderBy(asc(mailboxAssignments.userEmail)),
      ]);

      const byBox = new Map<string, string[]>();
      for (const row of assignments) {
        const list = byBox.get(row.localPart) ?? [];
        list.push(row.userEmail);
        byBox.set(row.localPart, list);
      }

      return NextResponse.json({
        domain: getMailDomain(),
        mailboxes: boxes.map((box) => ({
          localPart: box.localPart,
          label: mailboxLabel(box.localPart, box.label),
          address: mailboxAddress(box.localPart),
          assignees: byBox.get(box.localPart) ?? [],
        })),
      });
    }

    if (admin.response.status === 403) {
      const auth = await requireMailSession();
      if (!auth.ok) return auth.response;
      return NextResponse.json({
        domain: getMailDomain(),
        mailboxes: auth.mailboxes,
      });
    }

    return admin.response;
  } catch (error) {
    console.error("[mail:boxes:get] failed:", error);
    return NextResponse.json(
      { error: "Could not load mailboxes. Try again in a moment." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireMailAdminMutation(request);
    if (!auth.ok) return auth.response;

    let body: { localPart?: string; label?: string; userEmail?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }

    const parsed = parseMailboxCreate(body);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const db = getDb();
    const [box] = await db
      .insert(mailboxesTable)
      .values({ localPart: parsed.localPart, label: parsed.label })
      .onConflictDoUpdate({
        target: mailboxesTable.localPart,
        set: parsed.label ? { label: parsed.label } : { localPart: parsed.localPart },
      })
      .returning();

    if (parsed.userEmail) {
      await db
        .insert(mailboxAssignments)
        .values({
          localPart: box.localPart,
          userEmail: parsed.userEmail,
        })
        .onConflictDoNothing({
          target: [mailboxAssignments.localPart, mailboxAssignments.userEmail],
        });
      await invalidateMailboxCache(parsed.userEmail);
    }

    await invalidateAllAdminMailboxCaches();

    return NextResponse.json({
      ok: true,
      mailbox: {
        localPart: box.localPart,
        label: mailboxLabel(box.localPart, box.label),
        address: mailboxAddress(box.localPart),
      },
    });
  } catch (error) {
    console.error("[mail:boxes:post] failed:", error);
    return NextResponse.json(
      { error: "Could not create mailbox. Try again." },
      { status: 500 },
    );
  }
}
