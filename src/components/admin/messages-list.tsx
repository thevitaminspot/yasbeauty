"use client";

import { useMemo, useState } from "react";
import { adminField } from "@/components/admin/form-styles";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { ContactMessage } from "@/lib/messages-store";

function when(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function MessagesList({ rows }: { rows: ContactMessage[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      `${row.name} ${row.email} ${row.phone} ${row.message}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);

  const pagination = usePaginatedList(filtered, query);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search messages…"
          className={`${adminField} mt-0 w-full max-w-sm`}
        />
        <p className="text-xs tabular-nums text-muted">
          {filtered.length} message{filtered.length === 1 ? "" : "s"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>
            {query.trim() ? "No messages match." : "No messages yet."}
          </AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap
          pagination={pagination.tablePaginationProps("messages")}
          scroll={false}
        >
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((row) => (
              <li
                key={row.id}
                className="px-5 py-5 transition-colors hover:bg-paper-2/50 sm:px-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-sans text-base font-semibold tracking-[-0.02em] text-ink">
                    {row.name}
                  </p>
                  <time
                    dateTime={row.createdAt}
                    className="text-xs tabular-nums text-muted"
                  >
                    {when(row.createdAt)}
                  </time>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${row.email}`}
                    className="inline-flex items-center rounded-full border border-line bg-paper-2 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
                  >
                    {row.email}
                  </a>
                  {row.phone ? (
                    <a
                      href={`tel:${row.phone}`}
                      className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-xs font-medium tabular-nums text-neutral-700 transition hover:border-ink hover:text-ink"
                    >
                      {row.phone}
                    </a>
                  ) : null}
                </div>

                <p className="mt-3.5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                  {row.message}
                </p>
              </li>
            ))}
          </ul>
        </PaginatedTableWrap>
      )}
    </div>
  );
}
