"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGhostBtn, adminPrimaryBtn } from "@/components/admin/form-styles";

type CheckResult = {
  id: string;
  label: string;
  group: "frontend" | "backend" | "config";
  ok: boolean;
  detail: string;
};

type HealthPayload = {
  ok: boolean;
  checkedAt: string;
  checks: CheckResult[];
};

export function SystemHealthPanel() {
  const [data, setData] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const started = performance.now();
      const res = await fetch("/api/admin/health", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload) {
        throw new Error(payload?.error || "Health check failed.");
      }

      const latency = Math.round(performance.now() - started);
      const frontChecks: CheckResult[] = [
        {
          id: "front-admin",
          label: "Admin UI reachable",
          group: "frontend",
          ok: true,
          detail: `Loaded health payload in ${latency}ms`,
        },
        {
          id: "front-json",
          label: "API JSON responses",
          group: "frontend",
          ok: Array.isArray(payload.checks),
          detail: Array.isArray(payload.checks)
            ? `${payload.checks.length} backend checks returned`
            : "Malformed health payload",
        },
      ];

      setData({
        ok: Boolean(payload.ok) && frontChecks.every((item) => item.ok),
        checkedAt: payload.checkedAt || new Date().toISOString(),
        checks: [...frontChecks, ...(payload.checks || [])],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Health check failed.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void run();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [run]);

  async function seedCatalogue() {
    setSeeding(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/system", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed-catalogue" }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || "Seed failed.");
      }
      const created = Number(payload.created ?? 0);
      setNotice(
        created > 0
          ? `Seeded ${created} catalogue row${created === 1 ? "" : "s"}.`
          : "Catalogue already present — nothing new to seed.",
      );
      await run();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Seed failed.");
    } finally {
      setSeeding(false);
    }
  }

  const groups: Array<CheckResult["group"]> = ["frontend", "backend", "config"];
  const groupLabels: Record<CheckResult["group"], string> = {
    frontend: "Frontend",
    backend: "Backend",
    config: "Configuration",
  };

  type CheckBadgeState = "pass" | "fail" | "info";

  function badgeStateFor(item: CheckResult): CheckBadgeState {
    if (item.id.endsWith("-loading") || item.id.endsWith("-empty")) {
      return "info";
    }
    if (item.ok) return "pass";
    if (item.detail.toLowerCase().startsWith("optional")) {
      return "info";
    }
    return "fail";
  }

  function badgeClass(state: CheckBadgeState) {
    const base =
      "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium";
    switch (state) {
      case "pass":
        return `${base} border-emerald-200 bg-emerald-50 text-emerald-800`;
      case "info":
        return `${base} border-line bg-paper-2 text-neutral-600`;
      case "fail":
        return `${base} border-red-200 bg-red-50 text-red-700`;
    }
  }

  function badgeLabel(state: CheckBadgeState) {
    switch (state) {
      case "pass":
        return "Pass";
      case "info":
        return "Info";
      case "fail":
        return "Fail";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void run()}
          disabled={loading}
          className={adminPrimaryBtn}
        >
          {loading ? "Testing…" : "Run front + back tests"}
        </button>
        <button
          type="button"
          onClick={() => void seedCatalogue()}
          disabled={seeding}
          className={adminGhostBtn}
        >
          {seeding ? "Seeding…" : "Seed starter catalogue"}
        </button>
        {data ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              data.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                data.ok ? "bg-emerald-600" : "bg-amber-600"
              }`}
            />
            {data.ok ? "All clear" : "Needs attention"}
          </span>
        ) : null}
      </div>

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

      <div className="space-y-4">
        {groups.map((group) => {
          const items =
            data?.checks.filter((item) => item.group === group) || [];
          const passed = items.filter((item) => item.ok).length;
          const rows: CheckResult[] = items.length
            ? items
            : loading
              ? [
                  {
                    id: `${group}-loading`,
                    label: "Checking…",
                    group,
                    ok: true,
                    detail: "",
                  },
                ]
              : [
                  {
                    id: `${group}-empty`,
                    label: "No checks yet",
                    group,
                    ok: false,
                    detail: "Run tests",
                  },
                ];

          return (
            <section
              key={group}
              className="overflow-hidden rounded-2xl border border-line bg-white"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-2/60 px-5 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  {groupLabels[group]}
                </h3>
                {items.length > 0 ? (
                  <span className="text-xs font-medium tabular-nums text-muted">
                    {passed}/{items.length} passing
                  </span>
                ) : null}
              </div>
              <ul className="divide-y divide-line/70">
                {rows.map((item) => {
                  const state = badgeStateFor(item);
                  return (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4 px-5 py-3.5 transition hover:bg-paper-2/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {item.label}
                        </p>
                        {item.detail ? (
                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            {item.detail}
                          </p>
                        ) : null}
                      </div>
                      <span className={badgeClass(state)}>
                        {badgeLabel(state)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
