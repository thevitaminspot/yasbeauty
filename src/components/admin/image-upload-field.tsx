"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  getAdminImageUploadSignature,
  uploadAdminImage,
} from "@/actions/admin";
import { adminGhostBtn, adminLabel } from "@/components/admin/form-styles";

const MAX_INPUT_BYTES = 25_000_000;
const MAX_CLOUDINARY_BYTES = 9_500_000;
const OPTIMIZE_THRESHOLD_BYTES = 3_500_000;
const MAX_DIMENSION_PX = 2400;
const DIRECT_UPLOAD_TIMEOUT_MS = 45_000;

const DIRECT_WEB_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function isHeicLike(file: File): boolean {
  const type = file.type.toLowerCase();
  if (type === "image/heic" || type === "image/heif") return true;
  return /\.(heic|heif)$/i.test(file.name);
}

function isTransparencyFormat(file: File): boolean {
  const type = file.type.toLowerCase();
  return (
    type === "image/png" ||
    type === "image/webp" ||
    type === "image/avif" ||
    /\.(png|webp|avif)$/i.test(file.name)
  );
}

function toSafeFilename(name: string, ext: string): string {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "image"}.${ext}`;
}

function loadBrowserImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("decode_failed"));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

async function optimizeImageToJpeg(file: File): Promise<File | null> {
  try {
    const img = await loadBrowserImage(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Fill white behind transparent sources when converting to JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.88, 0.78, 0.66]) {
      const blob = await canvasToBlob(canvas, "image/jpeg", quality);
      if (blob && blob.size > 0 && blob.size <= MAX_CLOUDINARY_BYTES) {
        return new File([blob], toSafeFilename(file.name, "jpg"), {
          type: "image/jpeg",
        });
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function prepareImageForUpload(
  file: File,
): Promise<{ file: File } | { error: string }> {
  if (file.size <= 0) {
    return { error: "That image file appears to be empty." };
  }
  if (file.size > MAX_INPUT_BYTES) {
    return {
      error: "Image is over 25MB. Choose a smaller photo and try again.",
    };
  }

  const heic = isHeicLike(file);
  const type = file.type.toLowerCase();
  const isImageMime = !type || type === "application/octet-stream" || type.startsWith("image/");
  if (!heic && !isImageMime) {
    return { error: "Choose a JPG, PNG, WebP, or HEIC image." };
  }

  const shouldOptimize =
    heic ||
    file.size > MAX_CLOUDINARY_BYTES ||
    (!isTransparencyFormat(file) && file.size > OPTIMIZE_THRESHOLD_BYTES);

  if (shouldOptimize) {
    const optimized = await optimizeImageToJpeg(file);
    if (optimized) {
      return { file: optimized };
    }
    if (heic) {
      return {
        error:
          "HEIC photos can't be converted in this browser. Export as JPG or PNG, or upload from Safari.",
      };
    }
    if (file.size > MAX_CLOUDINARY_BYTES) {
      return {
        error: "Image is over 10MB and couldn't be resized. Choose a smaller photo.",
      };
    }
  }

  if (
    type &&
    type !== "application/octet-stream" &&
    !DIRECT_WEB_MIMES.has(type)
  ) {
    const converted = await optimizeImageToJpeg(file);
    if (converted) return { file: converted };
    return { error: "Only JPG, PNG, WebP, or AVIF images are supported." };
  }

  return { file };
}

export function ImageUploadField({
  label = "Image",
  value,
  onChange,
  onUploadingChange,
}: {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const onChangeRef = useRef(onChange);
  const onUploadingChangeRef = useRef(onUploadingChange);
  const uploadSeqRef = useRef(0);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onUploadingChangeRef.current = onUploadingChange;
  }, [onUploadingChange]);

  useEffect(() => {
    return () => {
      uploadSeqRef.current += 1;
    };
  }, []);

  function updateUploading(next: boolean) {
    setUploading(next);
    onUploadingChangeRef.current?.(next);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const seq = ++uploadSeqRef.current;
    setError("");
    updateUploading(true);

    try {
      const prepared = await prepareImageForUpload(file);
      if (uploadSeqRef.current !== seq) return;
      if ("error" in prepared) {
        setError(prepared.error);
        return;
      }

      const uploadFile = prepared.file;

      // Primary path: direct signed upload to Cloudinary (bypasses Vercel's 4.5MB payload limit).
      const signed = await getAdminImageUploadSignature();
      if (uploadSeqRef.current !== seq) return;

      if (!signed.ok) {
        setError(signed.error || "Image uploads aren't available right now.");
        return;
      }

      const form = new FormData();
      form.append("file", uploadFile, uploadFile.name);
      form.append("api_key", signed.apiKey);
      form.append("timestamp", String(signed.timestamp));
      form.append("signature", signed.signature);
      form.append("folder", signed.folder);
      form.append("allowed_formats", signed.allowedFormats);

      const controller = new AbortController();
      const timer = window.setTimeout(
        () => controller.abort(),
        DIRECT_UPLOAD_TIMEOUT_MS,
      );

      let response: Response | null = null;
      let directTimedOut = false;
      try {
        response = await fetch(
          `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
          {
            method: "POST",
            body: form,
            signal: controller.signal,
          },
        );
      } catch (fetchErr) {
        if (fetchErr instanceof DOMException && fetchErr.name === "AbortError") {
          directTimedOut = true;
        }
      } finally {
        window.clearTimeout(timer);
      }

      if (uploadSeqRef.current !== seq) return;

      if (directTimedOut) {
        setError("Upload timed out. Check your connection and try again.");
        return;
      }

      let payload: { secure_url?: string; error?: { message?: string } } = {};
      if (response) {
        const rawText = await response.text();
        try {
          payload = JSON.parse(rawText) as typeof payload;
        } catch {
          payload = {};
        }

        const expectedPrefix = `https://res.cloudinary.com/${signed.cloudName}/`;
        if (
          response.ok &&
          typeof payload.secure_url === "string" &&
          payload.secure_url.startsWith(expectedPrefix)
        ) {
          onChangeRef.current(payload.secure_url);
          return;
        }
      }

      // Fallback to server action only for compact payloads (< 3.5MB) in case direct upload was blocked.
      if (uploadFile.size <= OPTIMIZE_THRESHOLD_BYTES) {
        const fallbackBody = new FormData();
        fallbackBody.set("file", uploadFile);
        const fallback = await uploadAdminImage(fallbackBody);
        if (uploadSeqRef.current !== seq) return;
        if ("url" in fallback && fallback.url) {
          onChangeRef.current(fallback.url);
          return;
        }
        setError(
          "error" in fallback && fallback.error
            ? fallback.error
            : payload.error?.message || "Couldn't upload that image. Try another file.",
        );
        return;
      }

      setError(
        payload.error?.message ||
          "Couldn't upload that image. Try another JPG or PNG file.",
      );
    } catch (err) {
      if (uploadSeqRef.current !== seq) return;
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Upload timed out. Check your connection and try again.");
      } else {
        setError("Couldn't upload that image. Check your connection and try again.");
      }
    } finally {
      if (uploadSeqRef.current === seq) {
        updateUploading(false);
      }
    }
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
            <label
              className={`${adminGhostBtn} ${
                uploading ? "pointer-events-none opacity-60" : "cursor-pointer"
              }`}
            >
              {uploading
                ? "Uploading…"
                : value
                  ? "Replace image"
                  : "Upload image"}
              <input
                type="file"
                accept="image/*,.heic,.heif"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void onFile(file);
                }}
              />
            </label>
            {value ? (
              <button
                type="button"
                disabled={uploading}
                className="text-xs font-medium text-muted underline underline-offset-4 transition hover:text-ink disabled:opacity-45"
                onClick={() => {
                  uploadSeqRef.current += 1;
                  setError("");
                  onChangeRef.current("");
                }}
              >
                Remove
              </button>
            ) : null}
          </div>
          <p className="text-xs text-muted">
            JPG, PNG, WebP, or HEIC. Large photos are optimized automatically.
          </p>
          {error ? (
            <p role="alert" className="text-xs text-red-700">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
