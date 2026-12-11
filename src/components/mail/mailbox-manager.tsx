"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  adminField,
  adminGhostBtn,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";

type ManagedMailbox = {
  localPart: string;
  label: string;
  address: string;
  assignees: string[];
};

export function MailboxManager({ initialDomain }: { initialDomain: string }) {
  const [domain, setDomain] = useState(initialDomain);
  const [mailboxes, setMailboxes] = useState<ManagedMailbox[]>([]);
  const [localPart, setLocalPart] = useState("");
  const [label, setLabel] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [assignBox, setAssignBox] = useState("");
  const [assignEmail, setAssignEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mail/boxes", {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data && typeof data.error === "string" && data.error) ||
            "Failed to load mailboxes.",
        );
      }
      setDomain(data.domain || initialDomain);
      setMailboxes(data.mailboxes || []);
      setAssignBox((current) => current || data.mailboxes?.[0]?.localPart || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load mailboxes.",
      );
    } finally {
      setLoading(false);
    }
  }, [initialDomain]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/mail/boxes", { credentials: "same-origin" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            (data && typeof data.error === "string" && data.error) ||
              "Failed to load mailboxes.",
          );
        }
        if (cancelled) return;
        setDomain(data.domain || initialDomain);
        setMailboxes(data.mailboxes || []);
        setAssignBox(
          (current) => current || data.mailboxes?.[0]?.localPart || "",
        );
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load mailboxes.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialDomain]);

  async function createMailbox(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/mail/boxes", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localPart, label, userEmail }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Could not create mailbox.");
      }
      setLocalPart("");
      setLabel("");
      setUserEmail("");
      setNotice(`Saved ${data.mailbox?.address || "mailbox"}.`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create mailbox.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function assignMailbox(event: FormEvent, remove = false) {
    event.preventDefault();
    if (saving || !assignBox || !assignEmail) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/mail/boxes/assign", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localPart: assignBox,
          userEmail: assignEmail,
          remove,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Assignment failed.");
      }
      setNotice(
        remove
          ? `Removed ${assignEmail} from ${assignBox}@${domain}.`
          : `Assigned ${assignEmail} to ${assignBox}@${domain}.`,
      );
      setAssignEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assignment failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
          Create mailbox
        </h2>
        <p className="mt-1 text-sm text-muted">
          Add any address on @{domain}. Incoming mail matching that local-part
          routes here automatically via Resend.
        </p>
        <form onSubmit={createMailbox} className="mt-5 grid gap-3 sm:grid-cols-2">
          <input
            required
            value={localPart}
            onChange={(e) => setLocalPart(e.target.value)}
            placeholder={`name (creates name@${domain})`}
            className={`${adminField} mt-0`}
          />
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Display name (e.g. Yas Beauty Studio)"
            className={`${adminField} mt-0`}
          />
          <input
            type="email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            placeholder="Assign to Clerk login email (optional)"
            className={`${adminField} mt-0 sm:col-span-2`}
          />
          <button
            type="submit"
            disabled={saving}
            className={`${adminPrimaryBtn} sm:col-span-2`}
          >
            {saving ? "Saving…" : "Create mailbox"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
          Assign team member
        </h2>
        <p className="mt-1 text-sm text-muted">
          Team members sign in via Clerk and only see their assigned mailboxes at{" "}
          <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">
            /mail
          </code>
          . Admins always see all mailboxes.
        </p>
        <form
          onSubmit={(event) => assignMailbox(event, false)}
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.2fr_auto_auto]"
        >
          <select
            value={assignBox}
            onChange={(e) => setAssignBox(e.target.value)}
            className={`${adminField} mt-0`}
          >
            {mailboxes.map((box) => (
              <option key={box.localPart} value={box.localPart}>
                {box.address}
              </option>
            ))}
          </select>
          <input
            required
            type="email"
            value={assignEmail}
            onChange={(e) => setAssignEmail(e.target.value)}
            placeholder="member@gmail.com"
            className={`${adminField} mt-0`}
          />
          <button
            type="submit"
            disabled={saving || !assignBox}
            className={adminPrimaryBtn}
          >
            Assign
          </button>
          <button
            type="button"
            disabled={saving || !assignBox || !assignEmail}
            onClick={(event) => assignMailbox(event, true)}
            className={adminGhostBtn}
          >
            Remove
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
          Active mailboxes
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted">Loading…</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {mailboxes.map((box) => (
              <li
                key={box.localPart}
                className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{box.address}</p>
                  <p className="text-xs text-muted">{box.label}</p>
                </div>
                <p className="text-sm text-neutral-600">
                  {box.assignees.length === 0
                    ? "Admins only"
                    : box.assignees.join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
