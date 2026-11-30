"use client";

import { useMemo, useState } from "react";
import { adminField, adminGhostBtn } from "@/components/admin/form-styles";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { CustomerRow } from "@/lib/customers";

function when(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function CustomersList({ rows }: { rows: CustomerRow[] }) {
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      `${row.name} ${row.email} ${row.phone} ${row.sources.join(" ")}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);

  const pagination = usePaginatedList(filtered, query);

  const allEmails = useMemo(
    () => filtered.map((row) => row.email).join("\n"),
    [filtered],
  );

  async function copyAll() {
    if (!allEmails) return;
    await navigator.clipboard.writeText(allEmails);
    setCopiedKey("__all__");
    window.setTimeout(() => setCopiedKey(null), 2000);
  }

  async function copyOne(email: string) {
    await navigator.clipboard.writeText(email);
    setCopiedKey(email);
    window.setTimeout(() => setCopiedKey(null), 1500);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customers…"
          className={`${adminField} mt-0 w-full max-w-sm`}
        />
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs tabular-nums text-muted">
            {filtered.length} customer{filtered.length === 1 ? "" : "s"}
          </p>
          <button
            type="button"
            className={adminGhostBtn}
            onClick={() => void copyAll()}
            disabled={filtered.length === 0}
          >
            {copiedKey === "__all__" ? "Copied all" : "Copy all emails"}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>
            {query.trim() ? "No customers match." : "No customers yet."}
          </AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap
          pagination={pagination.tablePaginationProps("customers")}
        >
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper-2/70 text-xs font-medium text-muted">
              <tr>
                <th className="px-5 py-3.5 font-medium">Customer</th>
                <th className="px-5 py-3.5 font-medium">Email</th>
                <th className="px-5 py-3.5 font-medium">Activity</th>
                <th className="px-5 py-3.5 font-medium">Last seen</th>
                <th className="px-5 py-3.5 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {pagination.visible.map((row) => (
                <tr
                  key={row.email}
                  className="align-top transition-colors hover:bg-paper-2/50"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-ink">{row.name || "—"}</p>
                    {row.phone ? (
                      <p className="mt-1 text-xs tabular-nums text-muted">
                        {row.phone}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5">
                    <a
                      href={`mailto:${row.email}`}
                      className="break-all text-neutral-700 underline-offset-4 transition hover:text-ink hover:underline"
                    >
                      {row.email}
                    </a>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {row.sources.map((source) => (
                        <span
                          key={source}
                          className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[11px] font-medium capitalize text-neutral-600"
                        >
                          {source}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 tabular-nums text-neutral-700">
                    <p>
                      {row.orderCount} order{row.orderCount === 1 ? "" : "s"}
                    </p>
                    <p className="text-muted">
                      {row.bookingCount} booking
                      {row.bookingCount === 1 ? "" : "s"}
                    </p>
                    {row.messageCount > 0 ? (
                      <p className="text-muted">
                        {row.messageCount} message
                        {row.messageCount === 1 ? "" : "s"}
                      </p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-muted">
                    {when(row.lastSeenAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      className={`${adminGhostBtn} px-3.5 py-1.5`}
                      onClick={() => void copyOne(row.email)}
                    >
                      {copiedKey === row.email ? "Copied" : "Copy"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PaginatedTableWrap>
      )}
    </div>
  );
}
