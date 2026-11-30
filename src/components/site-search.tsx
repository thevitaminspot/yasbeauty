"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchSite, type SearchHit } from "@/lib/search-index";

export function SiteSearch({
  className = "",
  onNavigate,
  tone = "light",
  autoFocus = false,
}: {
  className?: string;
  onNavigate?: () => void;
  tone?: "light" | "dark";
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const dark = tone === "dark";
  const router = useRouter();
  const listId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [corpus, setCorpus] = useState<SearchHit[]>([]);
  const hits = useMemo(() => searchSite(query, 6, corpus), [query, corpus]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/search-corpus")
      .then((res) => res.json())
      .then((data: { hits?: SearchHit[] }) => {
        if (!cancelled) setCorpus(data.hits ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function goSearchPage() {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  const showResults = open && query.trim().length > 0;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <label className="sr-only" htmlFor={inputId}>
        Search catalog and services
      </label>

      <div
        className={`flex h-10 items-center gap-2 rounded-full border px-3.5 transition-colors duration-200 ${
          dark
            ? "border-white/20 bg-white/10 text-white focus-within:border-white/50"
            : "border-line bg-paper-2/70 text-ink focus-within:border-ink focus-within:bg-white"
        }`}
      >
        <span
          className="pointer-events-none shrink-0 text-neutral-400"
          aria-hidden
        >
          <SearchIcon />
        </span>

        <input
          id={inputId}
          type="search"
          value={query}
          placeholder="Search…"
          autoComplete="off"
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-autocomplete="list"
          className={`w-full min-w-0 bg-transparent text-[13px] outline-none ${
            dark
              ? "text-white placeholder:text-neutral-400"
              : "text-ink placeholder:text-neutral-500"
          }`}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              goSearchPage();
            }
            if (e.key === "Escape") {
              setOpen(false);
              (e.target as HTMLInputElement).blur();
            }
          }}
        />

        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="shrink-0 text-xs text-neutral-400 transition hover:text-ink"
          >
            ✕
          </button>
        ) : null}
      </div>

      {showResults ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-lg shadow-black/6"
        >
          {hits.length === 0 ? (
            <p className="px-4 py-4 text-xs text-muted">
              No matches for &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            <ul className="divide-y divide-line p-1.5">
              {hits.map((hit) => (
                <li key={`${hit.type}-${hit.id}`}>
                  <Link
                    href={hit.href}
                    role="option"
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition hover:bg-paper-2"
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {hit.title}
                      </span>
                      <span className="block truncate text-[11px] text-muted">
                        {hit.subtitle}
                      </span>
                    </div>
                    <span className="shrink-0 text-[10px] uppercase tracking-wider text-neutral-400">
                      {hit.type}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="flex w-full items-center justify-between border-t border-line px-4 py-2.5 text-xs font-medium text-ink transition hover:bg-paper-2"
            onClick={goSearchPage}
          >
            <span>All results</span>
            <span aria-hidden>→</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      className="size-3.5"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16.5 16.5 20 20" strokeLinecap="round" />
    </svg>
  );
}
