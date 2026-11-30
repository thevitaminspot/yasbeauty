import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProductCard } from "@/components/product-card";
import { categories } from "@/lib/categories";
import { getProductsByCategory } from "@/lib/products";
import type { ProductCategory } from "@/lib/product-types";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }> };

const shortCategoryNames: Record<ProductCategory, string> = {
  "lip-pigments": "Lip Pigments",
  "brow-pigments": "Brow & Liner",
  aftercare: "Aftercare",
  kits: "Kits & Tools",
};

export async function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return {};
  const canonicalPath = `/collections/${cat.slug}`;
  return {
    title: cat.name,
    description: cat.description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: `${cat.headline} | ${site.name}`,
      description: cat.description,
      url: canonicalPath,
      type: "website",
      images: [{ url: cat.image, alt: cat.headline }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cat.headline} | ${site.name}`,
      description: cat.description,
      images: [cat.image],
    },
  };
}

async function CollectionDetail({ params }: Props) {
  const { slug } = await params;
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const items = await getProductsByCategory(slug as ProductCategory);

  return (
    <>
      {/* Clean breadcrumb pill trail */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:mb-8"
      >
        <Link
          href="/"
          className="rounded-full border border-line bg-paper-2 px-3 py-1 font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
        >
          Home
        </Link>
        <span className="px-0.5 text-neutral-300" aria-hidden>
          /
        </span>
        <Link
          href="/shop"
          className="rounded-full border border-line bg-paper-2 px-3 py-1 font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
        >
          Shop
        </Link>
        <span className="px-0.5 text-neutral-300" aria-hidden>
          /
        </span>
        <span
          aria-current="page"
          className="rounded-full border border-ink bg-ink px-3 py-1 font-medium text-paper"
        >
          {category.name}
        </span>
      </nav>

      <PageHeader
        eyebrow="Collection"
        title={category.headline}
        lede={category.description}
      />

      {/* Quick pill switcher across all 4 collections + All Products */}
      <div className="mt-8 flex flex-col gap-3 border-y border-line py-4 sm:mt-10 sm:flex-row sm:items-center sm:justify-between">
        <nav
          className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
          aria-label="Switch collection"
        >
          <Link href="/shop" className={`${ui.chip} ${ui.chipIdle} shrink-0`}>
            All Products
          </Link>
          {categories.map((cat) => {
            const active = cat.slug === category.slug;
            return (
              <Link
                key={cat.slug}
                href={`/collections/${cat.slug}`}
                aria-current={active ? "page" : undefined}
                className={`${ui.chip} shrink-0 ${
                  active ? ui.chipActive : ui.chipIdle
                }`}
              >
                {shortCategoryNames[cat.slug] ?? cat.name}
              </Link>
            );
          })}
        </nav>

        <p className="shrink-0 text-xs tabular-nums text-muted">
          <span className="font-medium text-ink">{items.length}</span>{" "}
          {items.length === 1 ? "item" : "items"}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-line bg-paper-2 px-6 py-16 text-center">
          <p className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
            No products in this collection right now.
          </p>
          <p className="mt-2 text-sm text-neutral-600">
            Explore the full studio catalog to browse available stock.
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/shop" className={ui.btnPrimary}>
              Browse all products
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-10 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
          {items.map((product, index) => (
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

export default function CollectionPage(props: Props) {
  return (
    <div className={ui.pageShell}>
      <Suspense
        fallback={
          <div aria-hidden>
            <div className="mb-6 flex gap-2">
              <div className="h-7 w-16 animate-pulse rounded-full bg-paper-2" />
              <div className="h-7 w-16 animate-pulse rounded-full bg-paper-2" />
              <div className="h-7 w-28 animate-pulse rounded-full bg-paper-2" />
            </div>
            <div className="h-7 w-28 animate-pulse rounded-full bg-paper-2" />
            <div className="mt-4 h-12 w-2/3 animate-pulse rounded-2xl bg-paper-2" />
            <div className="mt-10 flex gap-2 border-y border-line py-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-10 w-28 animate-pulse rounded-full bg-paper-2"
                />
              ))}
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/5] animate-pulse rounded-2xl bg-paper-2" />
                  <div className="h-3 w-16 animate-pulse rounded-full bg-paper-2" />
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-paper-2" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <CollectionDetail params={props.params} />
      </Suspense>
    </div>
  );
}
