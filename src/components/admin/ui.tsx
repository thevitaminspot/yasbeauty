import Link from "next/link";
import type { ReactNode } from "react";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-neutral-600">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}

export function AdminQuickActions({ children }: { children: ReactNode }) {
  return <div className="mb-8 flex flex-wrap gap-2">{children}</div>;
}

export function AdminQuickAction({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition hover:border-ink hover:bg-ink hover:text-paper"
    >
      {children}
    </Link>
  );
}

export function AdminStatCard({
  href,
  label,
  value,
  hint,
}: {
  href?: string;
  label: string;
  value: string;
  hint?: string;
}) {
  const className =
    "block rounded-2xl border border-line bg-white p-5 transition duration-200 hover:border-ink sm:p-6";
  const body = (
    <>
      <span className="text-xs font-medium text-muted">{label}</span>
      <span className="mt-3 block font-sans text-3xl font-semibold tabular-nums tracking-[-0.03em] text-ink">
        {value}
      </span>
      {hint ? (
        <span className="mt-2 block text-xs leading-relaxed text-muted">
          {hint}
        </span>
      ) : null}
    </>
  );

  if (!href) return <div className={className}>{body}</div>;
  return (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}

export function AdminSection({
  title,
  href,
  linkLabel = "View all",
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            className="text-xs font-medium text-neutral-600 transition hover:text-ink"
          >
            {linkLabel} →
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function AdminPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-line bg-white ${className}`}
    >
      {children}
    </div>
  );
}

export function AdminEmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="text-sm text-muted">{children}</p>
    </div>
  );
}
