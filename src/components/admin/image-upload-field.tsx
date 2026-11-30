"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { uploadAdminImage } from "@/actions/admin";
import { adminGhostBtn, adminLabel } from "@/components/admin/form-styles";

export function ImageUploadField({
  label = "Image",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    const body = new FormData();
    body.set("file", file);
    start(async () => {
      const result = await uploadAdminImage(body);
      if ("url" in result && result.url) {
        onChange(result.url);
        return;
      }
      setError(
        "error" in result && result.error
          ? result.error
          : "Upload failed.",
      );
    });
  }

  return (
    <div className="md:col-span-2">
      <p className={adminLabel}>{label}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-4">
        <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-line bg-paper-2">
          {value ? (
            <Image
              src={value}
              alt=""
              fill
              className="object-cover"
              sizes="80px"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-[11px] font-medium text-muted">
              None
            </span>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className={`${adminGhostBtn} cursor-pointer`}>
              {pending ? "Uploading…" : value ? "Replace image" : "Upload image"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={pending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  onFile(file);
                }}
              />
            </label>
            {value ? (
              <button
                type="button"
                className="text-xs font-medium text-muted underline underline-offset-4 transition hover:text-ink"
                onClick={() => onChange("")}
              >
                Remove
              </button>
            ) : null}
          </div>
          <p className="text-xs text-muted">JPG or PNG, up to 8MB.</p>
          {error ? <p className="text-xs text-red-700">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
