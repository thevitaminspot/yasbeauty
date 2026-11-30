"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { categories } from "@/lib/categories";
import type { Product, ProductCategory } from "@/lib/product-types";
import { ui } from "@/lib/ui";

type Props = {
  products: Product[];
  category?: string;
};

type SortKey = "featured" | "name" | "price-asc" | "price-desc";

const categoryTabLabels: Record<ProductCategory, string> = {
  "lip-pigments": "Lip Pigments",
  "brow-pigments": "Brow & Liner",
  aftercare: "Aftercare",
  kits: "Kits & Tools",
};

const searchPlaceholders: Record<string, string> = {
  "lip-pigments": "Search lip shades…",
  "brow-pigments": "Search brow & liner shades…",
  aftercare: "Search aftercare…",
  kits: "Search kits & tools…",
};

function matchesQuery(product: Product, q: string) {
  if (!q) return true;
  const hay = [
    product.name,
    product.tagline,
    product.description,
    product.shade ?? "",
    product.volume,
    product.category,
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => hay.includes(token));
}

function sortProducts(list: Product[], sort: SortKey) {
  const next = [...list];
  switch (sort) {
    case "name":
      return next.sort((a, b) => a.name.localeCompare(b.name, "en"));
    case "price-asc":
      return next.sort((a, b) => a.price - b.price);
    case "price-desc":
      return next.sort((a, b) => b.price - a.price);
    case "featured":
    default:
      return next.sort((a, b) => {
        const score = (p: Product) =>
          (p.bestseller ? 2 : 0) + (p.featured ? 1 : 0);
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, "en");
      });
  }
}

export function ShopCatalog({ products, category }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    const byCategory = category
      ? products.filter((p) => p.category === category)
      : products;
    const matched = byCategory.filter((p) => matchesQuery(p, query.trim()));
    return sortProducts(matched, sort);
  }, [products, category, query, sort]);

  const placeholder =
    (category && searchPlaceholders[category]) ||
    "Search pigments, kits, aftercare…";

  const hasActiveFilters = Boolean(
    category || query.trim() || sort !== "featured",
  );

  function handleReset() {
    setQuery("");
    setSort("featured");
    if (category) {
      router.push("/shop");
    }
  }

  return (
    <>
      <div className="sticky top-[var(--header-h)] z-20 -mx-4 mt-8 border-y border-line bg-paper/95 px-4 py-3.5 backdrop-blur-md sm:-mx-6 sm:mt-10 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          {/* Horizontal scrollable full-pill category tabs */}
          <nav
            className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
            aria-label="Filter by category"
          >
            <Link
              href="/shop"
              className={`${ui.chip} shrink-0 gap-2 ${
                !category ? ui.chipActive : ui.chipIdle
              }`}
            >
              <span>All</span>
              <span
                className={`text-[11px] tabular-nums ${
                  !category ? "text-white/70" : "text-muted"
                }`}
              >
                {products.length}
              </span>
            </Link>
            {categories.map((cat) => {
              const active = category === cat.slug;
              const count = categoryCounts[cat.slug] ?? 0;
              return (
                <Link
                  key={cat.slug}
                  href={`/shop?category=${cat.slug}`}
                  className={`${ui.chip} shrink-0 gap-2 ${
                    active ? ui.chipActive : ui.chipIdle
                  }`}
                >
                  <span>{categoryTabLabels[cat.slug] ?? cat.name}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? "text-white/70" : "text-muted"
                    }`}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Rounded-full search input + sort selector */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-2.5 lg:shrink-0">
            <label className="relative block min-w-0 flex-1 sm:w-60 lg:w-64">
              <span className="sr-only">Search shop</span>
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                className="min-h-10 w-full rounded-full border border-line bg-paper-2 py-2 pl-9 pr-8 text-base font-normal text-ink outline-none transition placeholder:text-neutral-400 focus:border-ink focus:bg-white sm:text-xs"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-2 flex items-center px-1.5 text-muted transition hover:text-ink"
                >
                  <ClearIcon />
                </button>
              ) : null}
            </label>

            <label className="flex shrink-0 items-center gap-2">
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="min-h-10 w-full rounded-full border border-line bg-white px-4 py-2 text-base font-medium text-ink outline-none transition hover:border-ink focus:border-ink sm:w-auto sm:text-xs"
              >
                <option value="featured">Featured</option>
                <option value="name">Name A–Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Subtle catalog count row */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p className="tabular-nums">
          Showing <span className="font-medium text-ink">{filtered.length}</span>{" "}
          product{filtered.length === 1 ? "" : "s"}
          {query.trim() ? (
            <>
              {" "}
              for <span className="font-medium text-ink">“{query.trim()}”</span>
            </>
          ) : null}
        </p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleReset}
            className="font-medium text-ink underline-offset-4 transition hover:underline"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-paper-2 px-6 py-16 text-center">
          <p className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
            No products found
            {query.trim() ? ` for “${query.trim()}”` : " in this view"}.
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
            Try a different shade name, category, or clear your current filters
            to view the full catalog.
          </p>
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={handleReset}
              className={ui.btnPrimary}
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
          {filtered.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              delay={Math.min(index, 7) * 45}
            />
          ))}
        </div>
      )}
    </>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16.5 16.5 20 20" strokeLinecap="round" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" strokeLinecap="round" />
    </svg>
  );
}
