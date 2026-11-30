"use client";

import { pageRange } from "@/lib/pagination";

const controlClass =
  "inline-flex items-center gap-1 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 disabled:pointer-events-none disabled:opacity-40";

export type TablePaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  edge?: "top" | "bottom";
};

export function TablePagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "results",
  edge = "bottom",
}: TablePaginationProps) {
  if (totalItems === 0) return null;

  const { from, to } = pageRange(page, pageSize, totalItems);
  const borderClass =
    edge === "top" ? "border-b border-line" : "border-t border-line";

  return (
    <div
      className={`flex flex-col gap-3 ${borderClass} bg-paper-2/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between`}
    >
      <p className="text-xs tabular-nums text-muted">
        Showing {from}–{to} of {totalItems} {itemLabel}
      </p>
      <nav className="flex items-center gap-2" aria-label="Pagination">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={controlClass}
        >
          Previous
        </button>
        <span className="min-w-[5.5rem] text-center text-xs tabular-nums text-muted">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={controlClass}
        >
          Next
        </button>
      </nav>
    </div>
  );
}
