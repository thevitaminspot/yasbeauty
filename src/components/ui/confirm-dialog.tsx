"use client";

import type { ReactNode } from "react";
import { Modal } from "@/components/ui/modal";
import {
  adminDangerBtn,
  adminGhostBtn,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  detail,
  confirmLabel = "Confirm",
  cancelLabel = "Keep",
  pending = false,
  pendingLabel,
  tone = "danger",
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  detail?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  pendingLabel?: string;
  tone?: "danger" | "default";
  error?: string;
}) {
  function close() {
    if (pending) return;
    onClose();
  }

  return (
    <Modal open={open} onClose={close} title={title}>
      <div className="space-y-4">
        {detail ? (
          <div className="rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm text-neutral-700">
            {detail}
          </div>
        ) : null}

        <div className="text-sm leading-relaxed text-neutral-600">
          {description}
        </div>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={pending}
            onClick={close}
            className={adminGhostBtn}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className={tone === "danger" ? adminDangerBtn : adminPrimaryBtn}
          >
            {pending ? (pendingLabel ?? "Working…") : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
