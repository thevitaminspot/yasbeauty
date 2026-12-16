"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteService, saveService } from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { ServicePrice } from "@/components/service-price";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { bookingDepositNaira } from "@/lib/booking-deposit";
import { digitsOnly } from "@/lib/digits-input";
import { formatNaira } from "@/lib/format";
import type { StudioService } from "@/lib/services";

type Draft = {
  id?: string;
  name: string;
  slug: string;
  duration: string;
  fromPrice: string;
  wasPrice: string;
  deposit: string;
  summary: string;
  description: string;
  image: string;
  featured: boolean;
};

function emptyDraft(): Draft {
  return {
    name: "",
    slug: "",
    duration: "2–3 hrs",
    fromPrice: "85000",
    wasPrice: "",
    deposit: "15000",
    summary: "",
    description: "",
    image: "",
    featured: false,
  };
}

function fromService(service: StudioService): Draft {
  return {
    id: service.id,
    name: service.name,
    slug: service.slug,
    duration: service.duration,
    fromPrice: String(service.fromPrice),
    wasPrice:
      typeof service.wasPrice === "number" ? String(service.wasPrice) : "",
    deposit:
      typeof service.deposit === "number"
        ? String(service.deposit)
        : String(bookingDepositNaira(service)),
    summary: service.summary,
    description: service.description,
    image: service.image,
    featured: Boolean(service.featured),
  };
}

const compactBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

const compactDangerBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-neutral-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

export function ServicesManager({ services }: { services: StudioService[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<StudioService | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      `${s.name} ${s.slug} ${s.summary}`.toLowerCase().includes(q),
    );
  }, [services, query]);

  const pagination = usePaginatedList(filtered, query);

  function openCreate() {
    setMessage("");
    setFormError("");
    setImageUploading(false);
    setDraft(emptyDraft());
  }

  function openEdit(service: StudioService) {
    setMessage("");
    setFormError("");
    setImageUploading(false);
    setDraft(fromService(service));
  }

  function closeDraft() {
    if (pending || imageUploading) return;
    setFormError("");
    setDraft(null);
  }

  function save() {
    if (!draft || imageUploading) return;
    if (!draft.image.trim()) {
      setFormError("Upload a service image before saving.");
      return;
    }
    const snapshot = draft;
    setFormError("");
    start(async () => {
      try {
        const result = await saveService({
          id: snapshot.id,
          name: snapshot.name,
          slug: snapshot.slug,
          duration: snapshot.duration,
          fromPrice: Number(snapshot.fromPrice),
          wasPrice:
            snapshot.wasPrice.trim() === "" ? null : Number(snapshot.wasPrice),
          deposit:
            snapshot.deposit.trim() === "" ? null : Number(snapshot.deposit),
          summary: snapshot.summary,
          description: snapshot.description,
          image: snapshot.image,
          featured: snapshot.featured,
        });
        if (!result.ok) {
          setFormError(result.error);
          return;
        }
        setMessage(snapshot.id ? "Service updated." : "Service added.");
        setDraft(null);
        router.refresh();
      } catch (err) {
        console.error("[admin] saveService failed:", err);
        setFormError("Could not save service. Check your connection and try again.");
      }
    });
  }

  function remove(service: StudioService) {
    setMessage("");
    setDeleteError("");
    start(async () => {
      try {
        const result = await deleteService(service.id);
        if (!result.ok) {
          setDeleteError(result.error);
          return;
        }
        if (draft?.id === service.id) setDraft(null);
        setDeleteTarget(null);
        setMessage(`${service.name} deleted.`);
        router.refresh();
      } catch (err) {
        console.error("[admin] deleteService failed:", err);
        setDeleteError("Could not delete service. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search services…"
          aria-label="Search services"
          className={`${adminField} mt-0! w-full max-w-sm`}
        />
        <button type="button" onClick={openCreate} className={adminPrimaryBtn}>
          Add service
        </button>
      </div>

      {message ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
        >
          {message}
        </p>
      ) : null}

      <Modal
        open={Boolean(draft)}
        onClose={closeDraft}
        title={draft?.id ? "Edit service" : "New service"}
        size="lg"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              className={adminGhostBtn}
              disabled={pending || imageUploading}
              onClick={closeDraft}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending || imageUploading || !draft}
              onClick={save}
              className={adminPrimaryBtn}
            >
              {imageUploading
                ? "Uploading image…"
                : pending
                  ? "Saving…"
                  : "Save service"}
            </button>
          </div>
        }
      >
        {draft ? (
          <div className="grid gap-4 md:grid-cols-2">
            <ImageUploadField
              value={draft.image}
              onChange={(image) =>
                setDraft((prev) => (prev ? { ...prev, image } : prev))
              }
              onUploadingChange={setImageUploading}
            />
            <label className={adminLabel}>
              Name
              <input
                className={adminField}
                value={draft.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, name } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Slug
              <input
                className={adminField}
                value={draft.slug}
                placeholder="auto from name"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(e) => {
                  const slug = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, slug } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Duration
              <input
                className={adminField}
                value={draft.duration}
                onChange={(e) => {
                  const duration = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, duration } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              From price (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.fromPrice}
                onChange={(e) => {
                  const fromPrice = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, fromPrice } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Slash / was price (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.wasPrice}
                placeholder="e.g. 120000"
                onChange={(e) => {
                  const wasPrice = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, wasPrice } : prev));
                }}
              />
              <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-muted">
                Old price shown struck through. Must be higher than From price.
              </span>
            </label>
            <label className={adminLabel}>
              Deposit (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.deposit}
                placeholder="Booking deposit"
                onChange={(e) => {
                  const deposit = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, deposit } : prev));
                }}
              />
              <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-muted">
                Charged to hold the booking. Leave blank for defaults.
              </span>
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Summary
              <input
                className={adminField}
                value={draft.summary}
                onChange={(e) => {
                  const summary = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, summary } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Description
              <textarea
                rows={3}
                className={adminField}
                value={draft.description}
                onChange={(e) => {
                  const description = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, description } : prev));
                }}
              />
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong md:col-span-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.featured}
                onChange={(e) => {
                  const featured = e.target.checked;
                  setDraft((prev) => (prev ? { ...prev, featured } : prev));
                }}
              />
              Featured on homepage
            </label>
            {formError ? (
              <p
                className="md:col-span-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {formError}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>No services match.</AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap pagination={pagination.tablePaginationProps("services")}>
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((service) => (
              <li
                key={service.id}
                className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-paper-2/40"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-paper-2">
                  <Image
                    src={service.image}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-sans text-sm font-semibold tracking-[-0.01em] text-ink">
                      {service.name}
                    </p>
                    {service.featured ? (
                      <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted">
                    <span>{service.duration}</span>
                    <span aria-hidden className="text-neutral-300">
                      ·
                    </span>
                    <ServicePrice
                      service={service}
                      prefix="from "
                      className="font-medium text-ink"
                    />
                    <span aria-hidden className="text-neutral-300">
                      ·
                    </span>
                    <span>Deposit {formatNaira(bookingDepositNaira(service))}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    className={compactBtn}
                    onClick={() => openEdit(service)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    className={compactDangerBtn}
                    onClick={() => {
                      setDeleteError("");
                      setDeleteTarget(service);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </PaginatedTableWrap>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (pending) return;
          setDeleteError("");
          setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) remove(deleteTarget);
        }}
        title="Delete this service?"
        detail={
          deleteTarget ? (
            <>
              <p className="font-medium text-ink">{deleteTarget.name}</p>
              <p className="mt-1 text-xs tabular-nums text-muted">
                {deleteTarget.duration} ·{" "}
                <ServicePrice service={deleteTarget} prefix="from " />
              </p>
            </>
          ) : null
        }
        description={
          <>
            This permanently removes <strong>{deleteTarget?.name}</strong> from
            the studio menu. This cannot be undone.
          </>
        }
        confirmLabel="Delete service"
        cancelLabel="Keep service"
        pending={pending}
        pendingLabel="Deleting…"
        error={deleteError || undefined}
      />
    </div>
  );
}
