"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveDeliverySettingsAction } from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { digitsOnly } from "@/lib/digits-input";
import { formatNaira } from "@/lib/format";
import {
  mergeMajorAbujaAreas,
  newAbujaArea,
  type AbujaArea,
  type DeliverySettings,
} from "@/lib/delivery-types";

const compactBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

const compactDangerBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-neutral-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

export function DeliveryManager({
  initial,
}: {
  initial: DeliverySettings;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [settings, setSettings] = useState<DeliverySettings>(() => {
    const merged = mergeMajorAbujaAreas(initial.abujaAreas);
    return { ...initial, abujaAreas: merged };
  });
  const [message, setMessage] = useState(() => {
    const added =
      mergeMajorAbujaAreas(initial.abujaAreas).length -
      initial.abujaAreas.length;
    return added > 0
      ? `Added ${added} major Abuja location${added === 1 ? "" : "s"}. Save to keep them.`
      : "";
  });
  const [error, setError] = useState("");
  const [editError, setEditError] = useState("");
  const [query, setQuery] = useState("");
  const [newArea, setNewArea] = useState({ name: "", price: "3000" });
  const [outOfAbujaDraft, setOutOfAbujaDraft] = useState(
    String(initial.outOfAbujaPrice),
  );
  const [internationalDraft, setInternationalDraft] = useState(
    String(initial.internationalPrice),
  );
  const [editDraft, setEditDraft] = useState<{
    id: string;
    name: string;
    price: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...settings.abujaAreas].sort((a, b) =>
      a.name.localeCompare(b.name, "en"),
    );
    if (!q) return list;
    return list.filter(
      (area) =>
        area.name.toLowerCase().includes(q) ||
        area.id.toLowerCase().includes(q) ||
        String(area.price).includes(q),
    );
  }, [settings.abujaAreas, query]);

  const pagination = usePaginatedList(filtered, query);

  function openEdit(area: AbujaArea) {
    setError("");
    setEditError("");
    setEditDraft({
      id: area.id,
      name: area.name,
      price: String(area.price),
    });
  }

  function closeEdit() {
    setEditError("");
    setEditDraft(null);
  }

  function saveEdit() {
    if (!editDraft) return;
    const name = editDraft.name.trim();
    if (!name) {
      setEditError("Area name is required.");
      return;
    }
    const duplicate = settings.abujaAreas.some(
      (a) =>
        a.id !== editDraft.id &&
        a.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      setEditError("That area name is already used.");
      return;
    }
    setEditError("");
    setError("");
    setSettings((prev) => ({
      ...prev,
      abujaAreas: prev.abujaAreas.map((area) =>
        area.id === editDraft.id
          ? {
              ...area,
              name,
              price: Math.max(0, Math.round(Number(editDraft.price) || 0)),
            }
          : area,
      ),
    }));
    setEditDraft(null);
  }

  function removeArea(id: string) {
    setSettings((prev) => ({
      ...prev,
      abujaAreas: prev.abujaAreas.filter((area) => area.id !== id),
    }));
    if (editDraft?.id === id) closeEdit();
  }

  function addArea() {
    const name = newArea.name.trim();
    if (!name) {
      setError("Enter an Abuja area name.");
      return;
    }
    const exists = settings.abujaAreas.some(
      (a) => a.name.toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      setError("That area is already in the list.");
      return;
    }
    setError("");
    setMessage("");
    setSettings((prev) => ({
      ...prev,
      abujaAreas: [
        ...prev.abujaAreas,
        newAbujaArea(name, Number(newArea.price) || 0),
      ],
    }));
    setNewArea({ name: "", price: "3000" });
    setQuery(name);
  }

  function fillMajors() {
    setSettings((prev) => ({
      ...prev,
      abujaAreas: mergeMajorAbujaAreas(prev.abujaAreas),
    }));
    setMessage("Major Abuja locations filled. Save to keep them.");
    setError("");
  }

  function save() {
    setMessage("");
    setError("");
    const next: DeliverySettings = {
      ...settings,
      outOfAbujaPrice: Math.max(0, Math.round(Number(outOfAbujaDraft) || 0)),
      internationalPrice: Math.max(
        0,
        Math.round(Number(internationalDraft) || 0),
      ),
    };
    setSettings(next);
    start(async () => {
      const result = await saveDeliverySettingsAction(next);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("Delivery prices saved.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {message ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
        >
          {message}
        </p>
      ) : null}
      {error ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Abuja areas…"
          className={`${adminField} mt-0! w-full max-w-sm`}
          aria-label="Search Abuja areas"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={adminGhostBtn} onClick={fillMajors}>
            Fill major areas
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className={adminPrimaryBtn}
          >
            {pending ? "Saving…" : "Save delivery prices"}
          </button>
        </div>
      </div>

      <AdminPanel className="p-5 sm:p-6">
        <h2 className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
          Add Abuja area
        </h2>
        <p className="mt-1 text-xs text-muted">
          Add a neighbourhood and its delivery fee, then save delivery prices.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className={`${adminLabel} min-w-[12rem] flex-1`}>
            Area name
            <input
              className={adminField}
              value={newArea.name}
              placeholder="e.g. Jabi"
              onChange={(e) =>
                setNewArea((c) => ({ ...c, name: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addArea();
                }
              }}
            />
          </label>
          <label className={`${adminLabel} w-36`}>
            Fee (₦)
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={`${adminField} tabular-nums`}
              value={newArea.price}
              onChange={(e) =>
                setNewArea((c) => ({
                  ...c,
                  price: digitsOnly(e.target.value),
                }))
              }
            />
          </label>
          <button type="button" className={adminGhostBtn} onClick={addArea}>
            Add area
          </button>
        </div>
      </AdminPanel>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>
            {settings.abujaAreas.length === 0
              ? "No Abuja areas yet."
              : "No areas match your search."}
          </AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap
          pagination={pagination.tablePaginationProps("areas")}
        >
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-2/70 text-xs font-medium text-muted">
                <th className="px-5 py-3.5 font-medium">Area</th>
                <th className="px-5 py-3.5 font-medium">Fee (₦)</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {pagination.visible.map((area) => (
                <tr
                  key={area.id}
                  className="align-middle transition hover:bg-paper-2/40"
                >
                  <td className="px-5 py-3.5 font-medium text-ink">
                    {area.name}
                  </td>
                  <td className="px-5 py-3.5 tabular-nums text-neutral-700">
                    {formatNaira(area.price)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        className={compactBtn}
                        onClick={() => openEdit(area)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={compactDangerBtn}
                        onClick={() => removeArea(area.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PaginatedTableWrap>
      )}

      <Modal
        open={Boolean(editDraft)}
        onClose={closeEdit}
        title="Edit area"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              className={adminGhostBtn}
              onClick={closeEdit}
            >
              Cancel
            </button>
            <button
              type="button"
              className={adminPrimaryBtn}
              onClick={saveEdit}
            >
              Update area
            </button>
          </div>
        }
      >
        {editDraft ? (
          <div className="space-y-4">
            <label className={adminLabel}>
              Area name
              <input
                className={adminField}
                value={editDraft.name}
                onChange={(e) =>
                  setEditDraft((d) =>
                    d ? { ...d, name: e.target.value } : d,
                  )
                }
              />
            </label>
            <label className={adminLabel}>
              Fee (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={editDraft.price}
                onChange={(e) =>
                  setEditDraft((d) =>
                    d ? { ...d, price: digitsOnly(e.target.value) } : d,
                  )
                }
              />
            </label>
            {editError ? (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {editError}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <AdminPanel className="p-5 sm:p-6">
        <h2 className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
          Other destinations
        </h2>
        <p className="mt-1 text-xs text-muted">
          Flat delivery fees applied outside Abuja and for international orders.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={adminLabel}>
            Outside Abuja (Nigeria)
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={`${adminField} tabular-nums`}
              value={outOfAbujaDraft}
              onChange={(e) => setOutOfAbujaDraft(digitsOnly(e.target.value))}
            />
            <span className="mt-1.5 block text-xs font-normal normal-case tracking-normal tabular-nums text-muted">
              Currently{" "}
              {formatNaira(Math.max(0, Math.round(Number(outOfAbujaDraft) || 0)))}
            </span>
          </label>
          <label className={adminLabel}>
            International
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={`${adminField} tabular-nums`}
              value={internationalDraft}
              onChange={(e) =>
                setInternationalDraft(digitsOnly(e.target.value))
              }
            />
            <span className="mt-1.5 block text-xs font-normal normal-case tracking-normal tabular-nums text-muted">
              Currently{" "}
              {formatNaira(
                Math.max(0, Math.round(Number(internationalDraft) || 0)),
              )}
            </span>
          </label>
        </div>
      </AdminPanel>

      <button
        type="button"
        disabled={pending}
        onClick={save}
        className={adminPrimaryBtn}
      >
        {pending ? "Saving…" : "Save delivery prices"}
      </button>
    </div>
  );
}
