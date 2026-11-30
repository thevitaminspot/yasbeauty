import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ProductCard } from "@/components/product-card";
import { ServicePrice } from "@/components/service-price";
import { getProducts } from "@/lib/products";
import type { Product } from "@/lib/product-types";
import { searchSite, type SearchHit } from "@/lib/search-index";
import type { StudioService } from "@/lib/services";
import { getServices } from "@/lib/studio-services";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Search",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ q?: string }>;
};

const quickSuggestions = [
  "Amoré",
  "Nano Brows",
  "Lip Blush",
  "Aftercare",
  "Lamination",
  "Eyeliner",
];

async function SearchResults({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const [products, services] = await Promise.all([
    getProducts(),
    getServices(),
  ]);

  const productById = new Map<string, Product>(products.map((p) => [p.id, p]));
  const serviceById = new Map<string, StudioService>(
    services.map((s) => [s.id, s]),
  );

  const corpus: SearchHit[] = [
    ...products.map((p) => ({
      type: "product" as const,
      id: p.id,
      title: p.name,
      subtitle: `${p.shade ? `${p.shade} · ` : ""}${p.tagline}`,
      href: `/products/${p.slug}`,
    })),
    ...services.map((s) => ({
      type: "service" as const,
      id: s.id,
      title: s.name,
      subtitle: s.summary,
      href: `/book?service=${s.slug}`,
    })),
  ];

  const hits = query ? searchSite(query, 40, corpus) : [];

  const matchedProducts: Product[] = [];
  const matchedServices: StudioService[] = [];
  const matchedPages: SearchHit[] = [];

  for (const hit of hits) {
    if (hit.type === "product") {
      const found = productById.get(hit.id);
      if (found) matchedProducts.push(found);
    } else if (hit.type === "service") {
      const found = serviceById.get(hit.id);
      if (found) matchedServices.push(found);
    } else {
      matchedPages.push(hit);
    }
  }

  const totalResults =
    matchedProducts.length + matchedServices.length + matchedPages.length;

  return (
    <>
      {/* Shot-3-style full-pill search form */}
      <form
        action="/search"
        method="get"
        role="search"
        className="mt-8 flex max-w-2xl items-center gap-2 rounded-full border border-line bg-paper-2 p-1.5 transition focus-within:border-ink focus-within:bg-white"
      >
        <span className="pl-3.5 text-muted" aria-hidden>
          <SearchIcon />
        </span>
        <input
          name="q"
          defaultValue={query}
          type="search"
          placeholder="Search shades, pigments, studio services…"
          aria-label="Search pigments, services, and pages"
          className="min-w-0 flex-1 bg-transparent px-1.5 py-2.5 text-base text-ink outline-none placeholder:text-neutral-400 sm:text-sm"
          autoFocus
        />
        <button
          type="submit"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-ink px-5 py-2 text-[13px] font-medium tracking-[-0.01em] text-paper transition hover:bg-neutral-800 active:scale-[0.98] sm:px-6"
        >
          Search
        </button>
      </form>

      {!query ? (
        <section className="mt-10">
          <p className="text-xs font-medium tracking-[0.04em] text-muted">
            Popular searches
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {quickSuggestions.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className={`${ui.chip} ${ui.chipIdle}`}
              >
                {term}
              </Link>
            ))}
          </div>
        </section>
      ) : totalResults === 0 ? (
        <div className="mt-12 rounded-3xl border border-line bg-paper-2 px-6 py-14 text-center">
          <p className={ui.eyebrow}>No results</p>
          <h2 className="mt-4 font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
            Nothing matched “{query}”.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
            Try searching a shade name, pigment line, or studio procedure — or
            jump straight into one of these popular queries.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {quickSuggestions.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className={`${ui.chip} ${ui.chipIdle}`}
              >
                {term}
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className={ui.btnPrimary}>
              Browse shop
            </Link>
            <Link href="/services" className={ui.btnSecondary}>
              View services
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 space-y-16">
          {/* Result summary bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3.5 text-xs text-muted">
            <p className="tabular-nums">
              Showing{" "}
              <span className="font-semibold text-ink">{totalResults}</span>{" "}
              result{totalResults === 1 ? "" : "s"} for{" "}
              <span className="font-semibold text-ink">“{query}”</span>
              {matchedProducts.length > 0 || matchedServices.length > 0 ? (
                <span className="ml-2 text-neutral-400">
                  ({matchedProducts.length} product
                  {matchedProducts.length === 1 ? "" : "s"} ·{" "}
                  {matchedServices.length} service
                  {matchedServices.length === 1 ? "" : "s"})
                </span>
              ) : null}
            </p>
            <Link
              href="/search"
              className="font-medium text-ink underline-offset-4 transition hover:underline"
            >
              Clear search
            </Link>
          </div>

          {/* Products section */}
          {matchedProducts.length > 0 ? (
            <section aria-labelledby="search-products-heading">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2
                    id="search-products-heading"
                    className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl"
                  >
                    Products
                  </h2>
                  <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2.5 py-0.5 text-xs font-medium tabular-nums text-neutral-700">
                    {matchedProducts.length}
                  </span>
                </div>
                <Link
                  href="/shop"
                  className="text-xs font-medium text-neutral-600 underline-offset-4 transition hover:text-ink hover:underline"
                >
                  Browse full shop →
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
                {matchedProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    delay={Math.min(index, 7) * 45}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {/* Studio Services section */}
          {matchedServices.length > 0 ? (
            <section aria-labelledby="search-services-heading">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2
                    id="search-services-heading"
                    className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl"
                  >
                    Studio Services
                  </h2>
                  <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2.5 py-0.5 text-xs font-medium tabular-nums text-neutral-700">
                    {matchedServices.length}
                  </span>
                </div>
                <Link
                  href="/services"
                  className="text-xs font-medium text-neutral-600 underline-offset-4 transition hover:text-ink hover:underline"
                >
                  All studio services →
                </Link>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {matchedServices.map((service) => (
                  <article
                    key={service.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition hover:border-ink"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-3 py-1 text-[11px] font-medium text-neutral-700">
                          {service.duration}
                        </span>
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                          Abuja Studio
                        </span>
                      </div>

                      <h3 className="mt-4 font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
                        {service.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                        {service.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                      <p className="text-sm font-semibold tabular-nums text-ink">
                        <ServicePrice service={service} />
                      </p>
                      <Link
                        href={`/book?service=${service.slug}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98]"
                      >
                        Book <span aria-hidden>→</span>
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* Site Pages section (only if matched) */}
          {matchedPages.length > 0 ? (
            <section aria-labelledby="search-pages-heading">
              <div className="flex items-center gap-3">
                <h2
                  id="search-pages-heading"
                  className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink"
                >
                  Pages
                </h2>
                <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2.5 py-0.5 text-xs font-medium tabular-nums text-neutral-700">
                  {matchedPages.length}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {matchedPages.map((page) => (
                  <Link
                    key={page.id}
                    href={page.href}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2"
                  >
                    <span>{page.title}</span>
                    <span className="text-muted">· {page.subtitle}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}

export default function SearchPage(props: Props) {
  return (
    <div className={ui.pageShell}>
      <PageHeader
        eyebrow="Search"
        title="Find pigments,"
        titleMuted="kits & services."
        lede="Search across our entire studio catalog, shade names, aftercare, and Abuja studio procedures."
      />
      <Suspense
        fallback={
          <div className="mt-8 space-y-6" aria-hidden>
            <div className="h-14 max-w-2xl animate-pulse rounded-full bg-paper-2" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-10 w-24 animate-pulse rounded-full bg-paper-2"
                />
              ))}
            </div>
          </div>
        }
      >
        <SearchResults searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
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
