"use client";

import type { ReactNode } from "react";

type QuantityStepperProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
  className?: string;
  disabled?: boolean;
  /** Tighter control for cart / checkout rows */
  compact?: boolean;
  /** Sibling control sharing the same border (e.g. Remove) */
  endSlot?: ReactNode;
};

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "Quantity",
  className = "",
  disabled = false,
  compact = false,
  endSlot,
}: QuantityStepperProps) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;
  const btn = compact ? "w-9" : "w-11";
  const height = compact ? "h-10" : "h-12";

  return (
    <div className={`flex w-fit flex-col gap-1.5 ${className}`}>
      {label ? (
        <span className="text-[11px] font-medium tracking-[0.04em] text-muted">
          {label}
        </span>
      ) : null}
      <div
        className={`inline-flex ${height} w-fit shrink-0 items-stretch overflow-hidden rounded-full border border-line bg-paper-2 transition-colors focus-within:border-ink ${
          disabled ? "opacity-55" : ""
        }`}
        role="group"
        aria-label={label || "Quantity"}
        aria-disabled={disabled || undefined}
      >
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={!canDecrease}
          onClick={() => canDecrease && onChange(value - 1)}
          className={`flex ${btn} shrink-0 items-center justify-center text-ink transition-colors hover:bg-paper-3 active:bg-neutral-200 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent`}
        >
          <MinusIcon />
        </button>
        <span
          className="flex min-w-[2.25rem] shrink-0 items-center justify-center px-1 text-sm font-semibold tabular-nums leading-none text-ink"
          aria-live="polite"
        >
          {value}
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={!canIncrease}
          onClick={() => canIncrease && onChange(value + 1)}
          className={`flex ${btn} shrink-0 items-center justify-center text-ink transition-colors hover:bg-paper-3 active:bg-neutral-200 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent`}
        >
          <PlusIcon />
        </button>
        {endSlot ? (
          <div className="flex items-stretch border-l border-line bg-white/70">
            {endSlot}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function MinusIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M3.5 8h9" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
    </svg>
  );
}
