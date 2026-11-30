"use client";

import Link from "next/link";
import { useState } from "react";
import { QuantityStepper } from "@/components/quantity-stepper";
import { useCart } from "@/context/cart-context";
import type { Product } from "@/lib/product-types";
import { ui } from "@/lib/ui";

export function AddToCartButton({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const { addItem, lines } = useCart();
  const stockKnown =
    typeof product.stock === "number" && Number.isFinite(product.stock);
  const stock = Math.max(0, Math.floor(stockKnown ? product.stock : 24));
  const inBag =
    lines.find((l) => l.product.id === product.id)?.quantity ?? 0;
  const remaining = Math.max(0, stock - inBag);
  const [quantity, setQuantity] = useState(1);
  const [addedQty, setAddedQty] = useState<number | null>(null);

  if (stockKnown && stock <= 0) {
    return (
      <div className={`space-y-2.5 ${className}`}>
        <button
          type="button"
          disabled
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line bg-paper-2 px-6 py-3 text-[13px] font-medium tracking-[-0.01em] text-muted"
        >
          Sold out
        </button>
        <p className="text-xs text-muted">
          Currently out of stock. Message our studio team for restock dates.
        </p>
      </div>
    );
  }

  const maxAdd = Math.max(1, remaining || stock);
  const clampedQty = Math.min(quantity, maxAdd);
  const limitReached = remaining <= 0;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-stretch gap-3">
        <QuantityStepper
          value={clampedQty}
          onChange={setQuantity}
          max={maxAdd}
          label=""
          disabled={limitReached}
          className="shrink-0"
        />
        <button
          type="button"
          disabled={limitReached}
          className={`${ui.btnPrimary} w-full flex-1`}
          onClick={() => {
            const qty = Math.min(clampedQty, remaining);
            if (qty < 1) return;
            addItem(product, qty);
            setAddedQty(qty);
            window.setTimeout(() => setAddedQty(null), 2400);
          }}
        >
          {limitReached
            ? "Bag limit reached"
            : addedQty !== null
              ? addedQty > 1
                ? `Added ${addedQty} to bag ✓`
                : "Added to bag ✓"
              : "Add to Bag"}
        </button>
      </div>

      {addedQty !== null || inBag > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-paper-2 px-4 py-2.5 text-xs">
          <span className="font-medium text-neutral-700">
            {addedQty !== null
              ? `Added to your bag (${inBag} total)`
              : limitReached
                ? `Maximum stock (${inBag}) in your bag`
                : `${inBag} currently in your bag`}
          </span>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 transition hover:underline"
          >
            View bag <span aria-hidden>→</span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
