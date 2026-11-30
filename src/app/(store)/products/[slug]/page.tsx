import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPrice, hasSlashAmount } from "@/components/service-price";
import { categories } from "@/lib/categories";
import {
  getAllProductSlugs,
  getProductBySlug,
  getProductsByCategory,
} from "@/lib/products";
import {
  absoluteUrl,
  serializeJsonLd,
  site,
} from "@/lib/site";
import { ui } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }> };

const singularCategoryLabel: Record<string, string> = {
  "lip-pigments": "Lip Pigment",
  "brow-pigments": "Brow & Liner",
  aftercare: "Aftercare",
  kits: "Kit & Tool",
};

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const description =
    product.description?.trim() ||
    [product.shade, product.tagline].filter(Boolean).join(" — ") ||
    `${product.name} (${product.volume}) by ${site.name}.`;
  const canonicalPath = `/products/${product.slug}`;
  const ogImages = (
    product.images?.length ? product.images : [product.image]
  )
    .filter(Boolean)
    .map((src) => ({ url: src, alt: product.name }));

  return {
    title: product.name,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: `${product.name} | ${site.name}`,
      description,
      url: canonicalPath,
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | ${site.name}`,
      description,
      images: ogImages.map((img) => img.url),
    },
  };
}

async function ProductDetail({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const categoryInfo = categories.find((c) => c.slug === product.category);
  const categoryName =
    categoryInfo?.name ?? product.category.replace("-", " ");
  const categoryShort =
    singularCategoryLabel[product.category] ?? categoryName;

  const related = (await getProductsByCategory(product.category))
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const stockKnown =
    typeof product.stock === "number" && Number.isFinite(product.stock);
  const stockCount = stockKnown ? Math.max(0, Math.floor(product.stock)) : 24;
  const outOfStock = stockKnown && stockCount <= 0;
  const lowStock = !outOfStock && stockKnown && stockCount <= 5;

  const onSale = hasSlashAmount(product.price, product.wasPrice);
  const discountPct =
    onSale && product.wasPrice
      ? Math.round(((product.wasPrice - product.price) / product.wasPrice) * 100)
      : 0;

  const galleryImages =
    product.images?.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const canonicalUrl = absoluteUrl(`/products/${product.slug}`);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.id,
    description:
      product.description?.trim() ||
      [product.shade, product.tagline].filter(Boolean).join(" — ") ||
      product.name,
    category: categoryName,
    image: galleryImages.map((src) => absoluteUrl(src)),
    brand: {
      "@type": "Brand",
      name: site.name,
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "NGN",
      price: product.price,
      availability: outOfStock
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: site.name,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      {/* Quiet breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-muted"
      >
        <Link href="/shop" className="transition hover:text-ink">
          Shop
        </Link>
        <span className="text-neutral-300" aria-hidden>
          /
        </span>
        <Link
          href={`/collections/${product.category}`}
          className="transition hover:text-ink"
        >
          {categoryName}
        </Link>
        <span className="text-neutral-300" aria-hidden>
          /
        </span>
        <span
          aria-current="page"
          className="max-w-[16rem] truncate font-medium text-ink sm:max-w-xs"
        >
          {product.name}
        </span>
      </nav>

      {/* Main 2-column split */}
      <div className="mt-6 grid items-start gap-10 sm:mt-8 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:col-span-6 xl:col-span-7">
          <ProductGallery name={product.name} images={galleryImages} />
        </div>

        <div className="min-w-0 lg:col-span-6 xl:col-span-5">
          {/* Quiet metadata line */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
            <span>
              {product.volume} · {categoryShort}
            </span>
            <span className="text-neutral-300" aria-hidden>
              ·
            </span>
            {outOfStock ? (
              <span>Sold out</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <span className="size-1.5 rounded-full bg-ink" aria-hidden />
                {lowStock ? `Only ${stockCount} left` : "In stock"}
              </span>
            )}
          </div>

          {/* Geometric title + italic serif tagline/shade */}
          <h1 className="mt-3 font-sans text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl">
            {product.name}
          </h1>

          {product.shade || product.tagline ? (
            <p className="mt-2 font-serif text-lg italic leading-snug text-neutral-600 sm:text-xl">
              {product.shade ? `${product.shade} — ` : ""}
              {product.tagline}
            </p>
          ) : null}

          {/* Prominent tabular price + savings pill */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink sm:text-[28px]">
              <ProductPrice product={product} />
            </p>
            {onSale && discountPct >= 5 ? (
              <span className="inline-flex items-center rounded-full bg-ink px-3 py-1 text-[11px] font-medium tabular-nums text-paper">
                Save {discountPct}%
              </span>
            ) : null}
          </div>

          {/* Add to bag control */}
          <div className="mt-6">
            <AddToCartButton product={product} />
          </div>

          {/* Serene <details> accordion */}
          <div className="mt-8 divide-y divide-line border-y border-line">
            <details className="group" open>
              <summary className="flex list-none items-center justify-between gap-4 py-4 text-sm font-semibold tracking-[-0.01em] text-ink transition hover:opacity-75 [&::-webkit-details-marker]:hidden">
                <span>Description</span>
                <AccordionPlus />
              </summary>
              <div className="pb-5 text-sm leading-relaxed text-neutral-600">
                {product.description}
              </div>
            </details>

            <details className="group">
              <summary className="flex list-none items-center justify-between gap-4 py-4 text-sm font-semibold tracking-[-0.01em] text-ink transition hover:opacity-75 [&::-webkit-details-marker]:hidden">
                <span>Ingredients</span>
                <AccordionPlus />
              </summary>
              <div className="pb-5 text-sm leading-relaxed text-neutral-600">
                {product.ingredients}
              </div>
            </details>

            <details className="group">
              <summary className="flex list-none items-center justify-between gap-4 py-4 text-sm font-semibold tracking-[-0.01em] text-ink transition hover:opacity-75 [&::-webkit-details-marker]:hidden">
                <span>How to use</span>
                <AccordionPlus />
              </summary>
              <div className="pb-5 text-sm leading-relaxed text-neutral-600">
                {product.usage}
              </div>
            </details>

            <details className="group">
              <summary className="flex list-none items-center justify-between gap-4 py-4 text-sm font-semibold tracking-[-0.01em] text-ink transition hover:opacity-75 [&::-webkit-details-marker]:hidden">
                <span>Cautions &amp; Pro-use note</span>
                <AccordionPlus />
              </summary>
              <div className="space-y-3 pb-5 text-sm leading-relaxed text-neutral-600">
                <p className="rounded-xl bg-paper-2 px-3.5 py-2.5 text-xs font-medium text-neutral-700">
                  Professional use only — formulated for trained PMU artists.
                </p>
                {product.cautions?.length > 0 ? (
                  <ul className="list-disc space-y-1.5 pl-4">
                    {product.cautions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 ? (
        <section className="mt-20 border-t border-line pt-14 sm:mt-24 sm:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={ui.sectionTitle}>You may also need</h2>
            <Link
              href={`/collections/${product.category}`}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink transition hover:opacity-65"
            >
              <span>View all {categoryName}</span>
              <span aria-hidden>→</span>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-10 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
            {related.map((p, index) => (
              <ProductCard key={p.id} product={p} delay={index * 60} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

export default function ProductPage(props: Props) {
  return (
    <div className={ui.pageShell}>
      <Suspense
        fallback={
          <div aria-hidden>
            <div className="flex gap-2">
              <div className="h-4 w-12 animate-pulse rounded bg-paper-2" />
              <div className="h-4 w-24 animate-pulse rounded bg-paper-2" />
            </div>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="aspect-[4/5] animate-pulse rounded-3xl bg-paper-2 lg:col-span-6 xl:col-span-7" />
              <div className="space-y-4 lg:col-span-6 xl:col-span-5">
                <div className="h-4 w-40 animate-pulse rounded bg-paper-2" />
                <div className="h-10 w-3/4 animate-pulse rounded-2xl bg-paper-2" />
                <div className="h-6 w-2/3 animate-pulse rounded-xl bg-paper-2" />
                <div className="h-8 w-36 animate-pulse rounded-xl bg-paper-2" />
                <div className="h-12 w-full animate-pulse rounded-full bg-paper-2" />
                <div className="h-44 w-full animate-pulse rounded-2xl bg-paper-2" />
              </div>
            </div>
          </div>
        }
      >
        <ProductDetail params={props.params} />
      </Suspense>
    </div>
  );
}

function AccordionPlus() {
  return (
    <span
      aria-hidden
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-line text-neutral-600 transition-transform duration-200 group-open:rotate-45"
    >
      <svg
        viewBox="0 0 16 16"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
      </svg>
    </span>
  );
}
