"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { setBookingStatus } from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminPillTab,
  adminPillTabActive,
  adminPillTabIdle,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import {
  bookingQueue,
  isOverdueBooking,
  type BookingQueue,
} from "@/lib/admin-bookings";
import type { BookingRequest } from "@/lib/bookings-store";
import { formatNaira } from "@/lib/format";

function formatWhen(iso: string) {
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

function statusLabel(status: BookingRequest["status"]) {
  switch (status) {
    case "pending":
      return "Request";
    case "confirmed":
      return "Confirmed";
    case "completed":
      return "Done";
    case "cancelled":
      return "Cancelled";
  }
}

function statusPillClass(status: BookingRequest["status"]) {
  switch (status) {
    case "pending":
      return "border-ink bg-ink text-paper";
    case "confirmed":
      return "border-line-strong bg-paper-2 text-ink";
    case "completed":
      return "border-line bg-white text-neutral-700";
    case "cancelled":
      return "border-line bg-paper-2/60 text-muted";
  }
}

function BookingActions({ row }: { row: BookingRequest }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const overdue = isOverdueBooking(
    row.status,
    row.preferredDate,
    row.preferredTime,
  );

  function setStatus(status: BookingRequest["status"], closeCancel = false) {
    setError("");
    start(async () => {
      const result = await setBookingStatus(row.id, status);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (closeCancel) setCancelOpen(false);
      router.refresh();
    });
  }

  if (row.status === "cancelled" || row.status === "completed") {
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-medium ${statusPillClass(
          row.status,
        )}`}
      >
        {statusLabel(row.status)}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {row.status === "pending" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => setStatus("confirmed")}
          className={`${adminPrimaryBtn} px-4 py-2`}
        >
          {pending ? "Saving…" : "Confirm booking"}
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => setStatus("completed")}
          className={`${adminPrimaryBtn} px-4 py-2`}
        >
          {pending
            ? "Saving…"
            : overdue
              ? "Mark done (overdue)"
              : "Mark session done"}
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError("");
          setCancelOpen(true);
        }}
        className={`${adminGhostBtn} px-4 py-2 text-neutral-600 hover:border-red-700 hover:bg-red-50 hover:text-red-700`}
      >
        Cancel
      </button>
      {error && !cancelOpen ? (
        <span className="w-full text-xs text-red-700" role="alert">
          {error}
        </span>
      ) : null}
      <ConfirmDialog
        open={cancelOpen}
        onClose={() => {
          if (pending) return;
          setError("");
          setCancelOpen(false);
        }}
        onConfirm={() => setStatus("cancelled", true)}
        title="Cancel this booking?"
        detail={
          <>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="mt-1">{row.serviceName}</p>
            <p className="mt-1 text-muted">
              Prefers {row.preferredDate} · {row.preferredTime}
            </p>
          </>
        }
        description="They’ll need to book again for a new time. This cannot be undone from admin."
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        pending={pending}
        pendingLabel="Cancelling…"
        error={cancelOpen ? error : undefined}
      />
    </div>
  );
}

const tabs: { id: BookingQueue; label: string }[] = [
  { id: "requests", label: "Requests" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export function BookingsList({
  rows,
  focusId,
}: {
  rows: BookingRequest[];
  focusId?: string;
}) {
  const [query, setQuery] = useState("");
  const [queue, setQueue] = useState<BookingQueue>(() => {
    const focused = focusId
      ? rows.find((row) => row.id === focusId)
      : undefined;
    if (focused) return bookingQueue(focused.status);
    if (rows.some((row) => row.status === "pending")) return "requests";
    if (rows.some((row) => bookingQueue(row.status) === "upcoming")) {
      return "upcoming";
    }
    return "all";
  });

  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById(`booking-${focusId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusId, queue]);

  const counts = useMemo(() => {
    const next = {
      requests: 0,
      upcoming: 0,
      completed: 0,
      cancelled: 0,
      all: rows.length,
    };
    for (const row of rows) next[bookingQueue(row.status)] += 1;
    return next;
  }, [rows]);

  const visible = useMemo(() => {
    const inQueue =
      queue === "all"
        ? rows
        : rows.filter((row) => bookingQueue(row.status) === queue);
    const q = query.trim().toLowerCase();
    if (!q) return inQueue;
    return inQueue.filter((row) =>
      `${row.serviceName} ${row.name} ${row.phone} ${row.email} ${row.status} ${row.preferredDate}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, queue, query]);

  const pagination = usePaginatedList(visible, `${queue}:${query}`);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const active = queue === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQueue(tab.id)}
                className={`${adminPillTab} ${
                  active ? adminPillTabActive : adminPillTabIdle
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums ${
                    active ? "text-paper/75" : "text-muted"
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guest, email, or service…"
          className={`${adminField} mt-0 w-full sm:max-w-xs`}
        />
      </div>

      {visible.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>
            {rows.length === 0
              ? "Bookings will show up here."
              : "No bookings in this view."}
          </AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap
          pagination={pagination.tablePaginationProps("bookings")}
          scroll={false}
        >
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((row) => {
              const overdue = isOverdueBooking(
                row.status,
                row.preferredDate,
                row.preferredTime,
              );
              const isFocused = focusId === row.id;
              return (
                <li
                  key={row.id}
                  id={`booking-${row.id}`}
                  className={
                    isFocused
                      ? "p-2.5 sm:p-3"
                      : "px-5 py-5 transition-colors hover:bg-paper-2/50 sm:px-6"
                  }
                >
                  <div
                    className={`flex flex-wrap items-start justify-between gap-4 ${
                      isFocused
                        ? "rounded-xl bg-paper-2 px-4 py-4 ring-1 ring-ink/15"
                        : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-sans text-base font-semibold tracking-[-0.02em] text-ink">
                          {row.serviceName}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusPillClass(
                            row.status,
                          )}`}
                        >
                          {statusLabel(row.status)}
                        </span>
                        {overdue ? (
                          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                            Overdue
                          </span>
                        ) : null}
                        {row.depositPaid || row.depositAmount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper-2 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-ink">
                            <span>
                              {row.depositPaid
                                ? "Deposit paid"
                                : "Deposit unpaid"}
                            </span>
                            {row.depositAmount > 0 ? (
                              <>
                                <span className="text-muted">·</span>
                                <span>
                                  {formatNaira(row.depositAmount / 100)}
                                </span>
                              </>
                            ) : null}
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-2 text-sm text-ink">
                        <span className="font-medium">{row.name}</span>
                        <span className="text-muted">
                          {" "}
                          · <span className="tabular-nums">{row.phone}</span>
                          {row.email ? ` · ${row.email}` : ""}
                        </span>
                      </p>

                      <p className="mt-1 text-sm text-neutral-600">
                        Prefers{" "}
                        <span className="font-medium tabular-nums text-ink">
                          {row.preferredDate}
                        </span>{" "}
                        ·{" "}
                        <span className="font-medium tabular-nums text-ink">
                          {row.preferredTime}
                        </span>
                      </p>

                      {row.notes ? (
                        <p className="mt-2.5 max-w-2xl rounded-xl border border-line bg-paper-2/70 px-3.5 py-2 text-sm leading-relaxed text-neutral-700">
                          {row.notes}
                        </p>
                      ) : null}

                      <p className="mt-2.5 text-xs tabular-nums text-muted">
                        Requested {formatWhen(row.createdAt)}
                      </p>
                    </div>
                    <BookingActions row={row} />
                  </div>
                </li>
              );
            })}
          </ul>
        </PaginatedTableWrap>
      )}
    </div>
  );
}
