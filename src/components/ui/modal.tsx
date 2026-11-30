"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const sizeClass = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
} as const;

export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: keyof typeof sizeClass;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }

    window.addEventListener("keydown", onKeyDown);

    // Autofocus once when the dialog opens — never again on parent re-renders,
    // or every keystroke would steal focus back to the first field.
    const panel = panelRef.current;
    const firstField = panel?.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
    );
    const target = firstField ?? panel;
    const frame = window.requestAnimationFrame(() => {
      target?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        className="animate-backdrop-in absolute inset-0 bg-ink/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`animate-modal-in relative z-10 flex max-h-[min(92vh,760px)] w-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-2xl outline-none ${sizeClass[size]}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4 sm:px-7 sm:py-5">
          <h2
            id={titleId}
            className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-9 items-center rounded-full border border-line bg-paper-2 px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-ink hover:bg-ink hover:text-paper"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 sm:px-7 sm:py-6">
          {children}
        </div>
        {footer ? (
          <div className="shrink-0 border-t border-line bg-paper-2/50 px-6 py-4 sm:px-7">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
