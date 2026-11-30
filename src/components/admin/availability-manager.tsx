"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  blockDate,
  saveWeeklyAvailability,
  unblockDate,
} from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { DateField } from "@/components/ui/date-field";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel, AdminSection } from "@/components/admin/ui";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import {
  weekdayLabel,
  type AvailabilityConfig,
  type BlockedDate,
  type TimeSlot,
} from "@/lib/availability-types";

function formatBlocked(date: string) {
  try {
    const [y, m, d] = date.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return date;
  }
}

const compactBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

const compactDangerBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-neutral-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

export function AvailabilityManager({
  availability,
  blocked,
}: {
  availability: AvailabilityConfig;
  blocked: BlockedDate[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [openWeekdays, setOpenWeekdays] = useState(availability.openWeekdays);
  const [slots, setSlots] = useState<TimeSlot[]>(availability.slots);
  const [blockForm, setBlockForm] = useState({ date: "", reason: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const blockedPagination = usePaginatedList(blocked, String(blocked.length));

  function toggleDay(index: number) {
    setOpenWeekdays((prev) => prev.map((open, i) => (i === index ? !open : open)));
  }

  function saveSchedule() {
    setMessage("");
    setError("");
    start(async () => {
      const result = await saveWeeklyAvailability(openWeekdays, slots);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("Weekly hours and slots saved.");
      router.refresh();
    });
  }

  function addSlot() {
    setSlots((prev) => [...prev, { id: "", label: "" }]);
  }

  function updateSlot(index: number, patch: Partial<TimeSlot>) {
    setSlots((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)),
    );
  }

  function removeSlot(index: number) {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  }

  function submitBlock(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    start(async () => {
      const result = await blockDate(blockForm.date, blockForm.reason);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBlockForm({ date: "", reason: "" });
      setMessage("Date blocked.");
      router.refresh();
    });
  }

  function removeBlocked(id: string) {
    setMessage("");
    setError("");
    start(async () => {
      const result = await unblockDate(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("Date unblocked.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
        >
          {message}
        </p>
      ) : null}

      <AdminSection title="Weekly schedule">
        <AdminPanel className="p-5 sm:p-6">
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {openWeekdays.map((open, index) => (
              <li key={weekdayLabel(index)}>
                <button
                  type="button"
                  aria-pressed={open}
                  onClick={() => toggleDay(index)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition ${
                    open
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-white text-muted hover:border-ink hover:text-ink"
                  }`}
                >
                  <span className="font-sans text-sm font-semibold tracking-[-0.01em]">
                    {weekdayLabel(index)}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      open
                        ? "bg-white/15 text-paper"
                        : "border border-line bg-paper-2 text-muted"
                    }`}
                  >
                    {open ? "Open" : "Closed"}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-8 border-t border-line pt-6">
            <div>
              <h3 className="font-sans text-sm font-semibold tracking-[-0.01em] text-ink">
                Preferred time slots
              </h3>
              <p className="mt-1 text-xs text-muted">
                24-hour slot ID and display label shown during booking.
              </p>
            </div>
            {slots.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-line-strong bg-paper-2/50 px-4 py-6 text-center text-sm text-muted">
                No time slots yet. Add a slot below.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {slots.map((slot, index) => (
                  <li
                    key={`slot-${index}`}
                    className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-paper-2/40 p-2.5"
                  >
                    <input
                      aria-label={`Slot ${index + 1} time value`}
                      className={`${adminField} mt-0! max-w-[8rem] tabular-nums`}
                      value={slot.id}
                      placeholder="16:30"
                      onChange={(e) => updateSlot(index, { id: e.target.value })}
                    />
                    <input
                      aria-label={`Slot ${index + 1} display label`}
                      className={`${adminField} mt-0! min-w-[10rem] flex-1`}
                      value={slot.label}
                      placeholder="4:30 PM"
                      onChange={(e) =>
                        updateSlot(index, { label: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className={compactDangerBtn}
                      onClick={() => removeSlot(index)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button type="button" className={adminGhostBtn} onClick={addSlot}>
                Add slot
              </button>
              <button
                type="button"
                disabled={pending}
                className={adminPrimaryBtn}
                onClick={saveSchedule}
              >
                {pending ? "Saving…" : "Save schedule"}
              </button>
            </div>
          </div>
        </AdminPanel>
      </AdminSection>

      <AdminSection title="Block a date">
        <AdminPanel className="p-5 sm:p-6">
          <form
            onSubmit={submitBlock}
            className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-end"
          >
            <label className={adminLabel}>
              Date
              <DateField
                required
                className="mt-1.5"
                inputClassName={adminField}
                value={blockForm.date}
                onChange={(e) =>
                  setBlockForm((prev) => ({ ...prev, date: e.target.value }))
                }
              />
            </label>
            <label className={`${adminLabel} min-w-[14rem] flex-1`}>
              Reason
              <input
                className={adminField}
                placeholder="Holiday, training day…"
                value={blockForm.reason}
                onChange={(e) =>
                  setBlockForm((prev) => ({ ...prev, reason: e.target.value }))
                }
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className={adminPrimaryBtn}
            >
              Block date
            </button>
          </form>
        </AdminPanel>
      </AdminSection>

      <AdminSection title="Blocked dates">
        {blocked.length === 0 ? (
          <AdminPanel>
            <AdminEmptyState>No blocked dates.</AdminEmptyState>
          </AdminPanel>
        ) : (
          <PaginatedTableWrap
            pagination={blockedPagination.tablePaginationProps("blocked dates")}
            scroll={false}
          >
            <ul className="divide-y divide-line/70">
              {blockedPagination.visible.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-paper-2/40"
                >
                  <div>
                    <p className="font-sans text-sm font-semibold tracking-[-0.01em] text-ink">
                      {formatBlocked(row.date)}
                    </p>
                    {row.reason ? (
                      <p className="mt-0.5 text-xs text-muted">{row.reason}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={pending}
                    className={compactBtn}
                    onClick={() => removeBlocked(row.id)}
                  >
                    Unblock
                  </button>
                </li>
              ))}
            </ul>
          </PaginatedTableWrap>
        )}
      </AdminSection>
    </div>
  );
}
