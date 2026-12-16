"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveTrainingSettingsAction } from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { AdminPanel } from "@/components/admin/ui";
import { digitsOnly } from "@/lib/digits-input";
import {
  cohortLabel,
  monthLabel,
  newTrainingCohort,
  type TrainingCohort,
  type TrainingSettings,
} from "@/lib/training-types";

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

const compactDangerBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-4 py-2 text-xs font-medium tracking-[-0.01em] text-neutral-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

export function TrainingManager({ initial }: { initial: TrainingSettings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [settings, setSettings] = useState<TrainingSettings>(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [draftMonth, setDraftMonth] = useState(12);
  const [draftYear, setDraftYear] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [yearDrafts, setYearDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initial.cohorts.map((c) => [c.id, String(c.year)]),
    ),
  );

  function setMode(mode: TrainingSettings["mode"]) {
    setError("");
    setMessage("");
    setSettings((prev) => ({ ...prev, mode }));
  }

  function addCohort() {
    setError("");
    setMessage("");
    const year = Number(draftYear) || new Date().getFullYear();
    const next = newTrainingCohort(draftMonth, year);
    const duplicate = settings.cohorts.some(
      (c) => c.month === next.month && c.year === next.year,
    );
    if (duplicate) {
      setError(`${cohortLabel(next)} is already listed.`);
      return;
    }
    setSettings((prev) => ({
      ...prev,
      cohorts: [...prev.cohorts, next].sort(
        (a, b) => a.year - b.year || a.month - b.month,
      ),
    }));
    setYearDrafts((prev) => ({ ...prev, [next.id]: String(next.year) }));
  }

  function removeCohort(id: string) {
    setError("");
    setMessage("");
    setSettings((prev) => ({
      ...prev,
      cohorts: prev.cohorts.filter((c) => c.id !== id),
    }));
    setYearDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function updateCohort(
    id: string,
    patch: Partial<Pick<TrainingCohort, "month" | "year">>,
  ) {
    setError("");
    setMessage("");
    setSettings((prev) => ({
      ...prev,
      cohorts: prev.cohorts
        .map((c) => (c.id === id ? { ...c, ...patch } : c))
        .sort((a, b) => a.year - b.year || a.month - b.month),
    }));
  }

  function commitYear(id: string, raw: string) {
    const year = Number(raw);
    if (!Number.isFinite(year) || year < 2024 || year > 2100) {
      const current = settings.cohorts.find((c) => c.id === id);
      setYearDrafts((prev) => ({
        ...prev,
        [id]: String(current?.year ?? new Date().getFullYear()),
      }));
      return;
    }
    updateCohort(id, { year: Math.round(year) });
    setYearDrafts((prev) => ({ ...prev, [id]: String(Math.round(year)) }));
  }

  function save() {
    setError("");
    setMessage("");
    start(async () => {
      try {
        const result = await saveTrainingSettingsAction(settings);
        if (!result.ok) {
          setError(result.error ?? "Could not save.");
          return;
        }
        setMessage("Training cohorts saved.");
        router.refresh();
      } catch (err) {
        console.error("[admin] saveTrainingSettingsAction failed:", err);
        setError("Could not save training settings. Try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <AdminPanel className="p-5 sm:p-6">
        <h2 className="font-sans text-base font-semibold tracking-[-0.02em] text-ink">
          How guests book training
        </h2>
        <p className="mt-1 text-xs text-muted">
          Choose whether guests select a month and year cohort or hold a place
          for the next unannounced intake.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={settings.mode === "cohorts"}
            onClick={() => setMode("cohorts")}
            className={`rounded-2xl border p-4 text-left text-sm transition ${
              settings.mode === "cohorts"
                ? "border-ink bg-ink text-paper"
                : "border-line bg-white text-ink hover:border-ink"
            }`}
          >
            <span className="block font-sans font-semibold tracking-[-0.01em]">
              Published cohorts
            </span>
            <span
              className={`mt-1 block text-xs leading-relaxed ${
                settings.mode === "cohorts"
                  ? "text-neutral-300"
                  : "text-muted"
              }`}
            >
              Guests pick a month and year (no calendar date).
            </span>
          </button>
          <button
            type="button"
            aria-pressed={settings.mode === "tba"}
            onClick={() => setMode("tba")}
            className={`rounded-2xl border p-4 text-left text-sm transition ${
              settings.mode === "tba"
                ? "border-ink bg-ink text-paper"
                : "border-line bg-white text-ink hover:border-ink"
            }`}
          >
            <span className="block font-sans font-semibold tracking-[-0.01em]">
              Will be announced
            </span>
            <span
              className={`mt-1 block text-xs leading-relaxed ${
                settings.mode === "tba" ? "text-neutral-300" : "text-muted"
              }`}
            >
              No date shown — deposit holds a place until you announce.
            </span>
          </button>
        </div>
      </AdminPanel>

      {settings.mode === "cohorts" ? (
        <AdminPanel className="p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-sans text-base font-semibold tracking-[-0.02em] text-ink">
                Cohorts
              </h2>
              <p className="mt-1 text-xs text-muted">
                Month and year only — guests never pick a day.
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {settings.cohorts.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line-strong bg-paper-2/50 px-4 py-8 text-center text-sm text-muted">
                No cohorts yet. Add December (or any month) below.
              </li>
            ) : (
              settings.cohorts.map((cohort) => (
                <li
                  key={cohort.id}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-paper-2/40 p-3.5 sm:flex-row sm:items-end"
                >
                  <label className="min-w-0 flex-1">
                    <span className={adminLabel}>Month</span>
                    <select
                      value={cohort.month}
                      onChange={(e) =>
                        updateCohort(cohort.id, {
                          month: Number(e.target.value),
                        })
                      }
                      className={adminField}
                    >
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {monthLabel(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="w-full sm:w-28">
                    <span className={adminLabel}>Year</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      value={yearDrafts[cohort.id] ?? String(cohort.year)}
                      onChange={(e) =>
                        setYearDrafts((prev) => ({
                          ...prev,
                          [cohort.id]: digitsOnly(e.target.value).slice(0, 4),
                        }))
                      }
                      onBlur={(e) => commitYear(cohort.id, e.target.value)}
                      className={`${adminField} tabular-nums`}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeCohort(cohort.id)}
                    className={`${compactDangerBtn} sm:mb-0.5`}
                  >
                    Remove
                  </button>
                </li>
              ))
            )}
          </ul>

          <div className="mt-6 border-t border-line pt-5">
            <p className={adminLabel}>Add cohort</p>
            <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Month</span>
                <select
                  value={draftMonth}
                  onChange={(e) => setDraftMonth(Number(e.target.value))}
                  className={`${adminField} mt-0!`}
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="w-full sm:w-28">
                <span className="sr-only">Year</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={draftYear}
                  onChange={(e) =>
                    setDraftYear(digitsOnly(e.target.value).slice(0, 4))
                  }
                  className={`${adminField} mt-0! tabular-nums`}
                />
              </label>
              <button
                type="button"
                onClick={addCohort}
                className={adminGhostBtn}
              >
                Add
              </button>
            </div>
          </div>
        </AdminPanel>
      ) : (
        <AdminPanel className="p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold tracking-[-0.02em] text-ink">
            Will be announced
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
            Booking shows “Next cohort — dates will be announced.” Guests still
            pay the training deposit. Switch back to published cohorts when you
            have month/year dates ready.
          </p>
        </AdminPanel>
      )}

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

      <button
        type="button"
        disabled={pending}
        onClick={save}
        className={adminPrimaryBtn}
      >
        {pending ? "Saving…" : "Save training settings"}
      </button>
    </div>
  );
}
