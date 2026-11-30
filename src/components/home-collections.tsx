"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/ui/reveal";
import type { Product } from "@/lib/product-types";
import { ui } from "@/lib/ui";

type ShowcaseTab = "all" | "pigments" | "kits-care";

const TABS: readonly { id: ShowcaseTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pigments", label: "Pigments" },
  { id: "kits-care", label: "Kits & Care" },
];

const DEFERRED_HOME_IDS = new Set(["aftercare-bright-serum"]);

function rankForShowcase(a: Product, b: Product) {
  const aOut = (a.stock ?? 0) <= 0 ? 1 : 0;
  const bOut = (b.stock ?? 0) <= 0 ? 1 : 0;
  if (aOut !== bOut) return aOut - bOut;

  const aBack = DEFERRED_HOME_IDS.has(a.id) ? 1 : 0;
  const bBack = DEFERRED_HOME_IDS.has(b.id) ? 1 : 0;
  if (aBack !== bBack) return aBack - bBack;

  const aScore = (a.bestseller ? 2 : 0) + (a.featured ? 1 : 0);
  const bScore = (b.bestseller ? 2 : 0) + (b.featured ? 1 : 0);
  return bScore - aScore;
}

export function HomeCollections({ products }: { products: Product[] }) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("all");

  const visibleProducts = useMemo(() => {
    const sorted = [...products].sort(rankForShowcase);

    if (activeTab === "pigments") {
      return sorted
        .filter(
          (p) => p.category === "lip-pigments" || p.category === "brow-pigments",
        )
        .slice(0, 8);
    }

    if (activeTab === "kits-care") {
      return sorted
        .filter((p) => p.category === "kits" || p.category === "aftercare")
        .slice(0, 8);
    }

    const lipPicks = sorted
      .filter((p) => p.category === "lip-pigments")
      .slice(0, 3);
    const browPicks = sorted
      .filter((p) => p.category === "brow-pigments")
      .slice(0, 2);
    const kitPicks = sorted.filter((p) => p.category === "kits").slice(0, 2);
    const carePicks = sorted
      .filter((p) => p.category === "aftercare")
      .slice(0, 1);

    const balanced = [...lipPicks, ...browPicks, ...kitPicks, ...carePicks];
    const seen = new Set(balanced.map((p) => p.id));
    for (const item of sorted) {
      if (balanced.length >= 8) break;
      if (!seen.has(item.id)) {
        balanced.push(item);
        seen.add(item.id);
      }
    }
    return balanced.slice(0, 8);
  }, [products, activeTab]);

  return (
    <section className={ui.sectionPad}>
      <div className={ui.sectionShell}>
        {/* Clean header row: Title + 3 underlined tabs + View all link */}
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-9">
            <h2 className={ui.sectionTitle}>Shop</h2>

            <div
              role="tablist"
              aria-label="Filter featured products"
              className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-line"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`-mb-px shrink-0 border-b-2 pb-2 text-[13px] tracking-[-0.01em] transition-colors duration-200 sm:text-sm ${
                      isActive
                        ? "border-ink font-semibold text-ink"
                        : "border-transparent font-medium text-muted hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Link
            href="/shop"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink transition hover:opacity-65"
          >
            <span>View all</span>
            <span aria-hidden>→</span>
          </Link>
        </Reveal>

        {/* 4-Column Spacious Product Grid */}
        <div
          role="tabpanel"
          className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:mt-12 lg:grid-cols-4 lg:gap-x-7"
        >
          {visibleProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              delay={Math.min(index * 40, 200)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
