"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ProductPrice, hasSlashAmount } from "@/components/service-price";
import { Reveal } from "@/components/ui/reveal";
import { useCart } from "@/context/cart-context";
import type { Product } from "@/lib/product-types";
import { ui } from "@/lib/ui";

export function ProductCard({
  product,
  delay = 0,
}: {
  product: Product;
  delay?: number;
}) {
  const { addItem } = useCart();
  const gallery =
    product.images?.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];
  const primary = gallery[0] ?? product.image;
  const hover = gallery.length > 1 ? gallery[1] : null;
  const [hovered, setHovered] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const onSale = hasSlashAmount(product.price, product.wasPrice);
  const discountPct =
    onSale && product.wasPrice
      ? Math.round(((product.wasPrice - product.price) / product.wasPrice) * 100)
      : 0;
  const outOfStock = (product.stock ?? 0) <= 0;

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <Reveal delay={delay} className="h-full">
      <article
        className="group flex h-full min-w-0 flex-col"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Shot-3 airy rounded-2xl neutral surface tile */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-black/[0.04]">
          <Link
            href={`/products/${product.slug}`}
            className="relative block size-full"
          >
            <Image
              src={primary}
              alt={product.name}
              fill
              className={`object-cover transition-all duration-500 ease-out ${
                hover && hovered
                  ? "scale-105 opacity-0"
                  : "opacity-100 group-hover:scale-[1.04]"
              }`}
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            />
            {hover ? (
              <Image
                src={hover}
                alt=""
                fill
                className={`object-cover transition-all duration-500 ease-out ${
                  hovered ? "scale-100 opacity-100" : "scale-105 opacity-0"
                }`}
                sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
              />
            ) : null}
          </Link>

          {/* Top-left Shot-3 crisp minimal badge */}
          <div className="pointer-events-none absolute left-3 top-3 z-[2] flex flex-wrap gap-1.5">
            {outOfStock ? (
              <span className="rounded-md border border-neutral-300 bg-white/95 px-2.5 py-1 text-[10px] font-medium tracking-tight text-neutral-500 backdrop-blur-xs">
                Sold out
              </span>
            ) : onSale && discountPct >= 5 ? (
              <span className="rounded-md border border-ink bg-ink px-2.5 py-1 text-[10px] font-medium tabular-nums text-white">
                -{discountPct}%
              </span>
            ) : product.bestseller ? (
              <span className="rounded-md border border-neutral-300 bg-white/95 px-2.5 py-1 text-[10px] font-medium tracking-tight text-ink backdrop-blur-xs">
                Bestseller
              </span>
            ) : product.featured ? (
              <span className="rounded-md border border-neutral-300 bg-white/95 px-2.5 py-1 text-[10px] font-medium tracking-tight text-ink backdrop-blur-xs">
                Studio pick
              </span>
            ) : null}
          </div>

          {/* Hover quick-add pill */}
          {!outOfStock ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`absolute bottom-3 right-3 z-[2] inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium shadow-md shadow-black/10 transition-all duration-200 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100 ${
                justAdded
                  ? "bg-ink text-paper opacity-100! translate-y-0!"
                  : "bg-white/95 text-ink backdrop-blur-xs hover:bg-ink hover:text-paper"
              }`}
              aria-label={`Add ${product.name} to bag`}
            >
              <span>{justAdded ? "Added ✓" : "+ Add"}</span>
            </button>
          ) : null}
        </div>

        {/* Clean airy product metadata */}
        <div className="mt-3.5 flex flex-1 flex-col px-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-medium text-muted">
              {product.volume}
            </p>
            {product.shade ? (
              <p className="truncate text-[11px] text-neutral-500">
                {product.shade}
              </p>
            ) : null}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 font-sans text-[15px] font-medium leading-snug tracking-[-0.01em] text-ink transition group-hover:opacity-75"
          >
            {product.name}
          </Link>

          <div className="mt-auto pt-2.5">
            <p className={ui.price}>
              <ProductPrice product={product} />
            </p>
          </div>
        </div>
      </article>
    </Reveal>
  );
}
