"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminPanel } from "@/components/admin/ui";

export function OrderTrackingLinkCard({
  token,
  canonicalOrigin,
}: {
  token: string;
  canonicalOrigin: string;
}) {
  const [copied, setCopied] = useState(false);
  const path = `/orders/${encodeURIComponent(token)}`;
  const fullUrl = `${canonicalOrigin.replace(/\/$/, "")}${path}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-secure / restricted clipboard contexts
      const input = document.createElement("input");
      input.value = fullUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <AdminPanel className="px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Customer tracking link
          </p>
          <p className="mt-1 truncate font-mono text-xs text-neutral-600">
            {path}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98]"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
          <Link
            href={path}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-ink px-3.5 py-1.5 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98]"
          >
            <span>Open view</span>
            <span aria-hidden>↗</span>
          </Link>
        </div>
      </div>
    </AdminPanel>
  );
}
