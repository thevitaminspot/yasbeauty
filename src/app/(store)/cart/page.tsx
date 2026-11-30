"use client";

import Image from "next/image";
import Link from "next/link";
import { QuantityStepper } from "@/components/quantity-stepper";
import { ProductPrice } from "@/components/service-price";
import { formatNaira } from "@/lib/format";
import { useCart } from "@/context/cart-context";
import { ui } from "@/lib/ui";

export default function CartPage() {
  const { lines, subtotal, setQuantity, removeItem, ready } = useCart();

  if (!ready) {
    return (
      <div className={ui.pageShell} aria-busy>
        <div className="h-9 w-36 animate-pulse rounded-full bg-paper-2" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="h-44 animate-pulse rounded-2xl bg-paper-2" />
          <div className="h-64 animate-pulse rounded-3xl bg-paper-2" />
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl bg-paper-2 px-6 py-12 text-center sm:px-10 sm:py-16">
          <p className={ui.eyebrow}>Shopping Bag</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
            Your bag <span className={ui.titleMuted}>is empty.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-neutral-600">
            Explore our semi-permanent lip pigments, brow shades, aftercare, and
            studio kits.
          </p>
          <Link href="/shop" className={`${ui.btnPrimary} group mt-8`}>
            <span>Continue shopping</span>
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          </Link>
        </div>
      </div>
    );
  }

  const totalUnits = lines.reduce((sum, line) => sum + line.quantity, 0);
  const itemLabel = totalUnits === 1 ? "1 item" : `${totalUnits} items`;

  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className={ui.eyebrow}>Shopping Bag</p>
            <h1 className={`${ui.pageTitle} mt-3`}>
              Your bag, <span className={ui.titleMuted}>{itemLabel}.</span>
            </h1>
          </div>
          <Link href="/shop" className={ui.btnGhost}>
            ← Continue shopping
          </Link>
        </header>

        <div className="mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
          <ul className="min-w-0 space-y-4">
            {lines.map(({ product, quantity }) => (
              <li
                key={product.id}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5"
              >
                <div className="flex min-w-0 gap-4 sm:gap-5">
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-paper-2 sm:h-32 sm:w-28"
                  >
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-300 hover:scale-[1.03]"
                      sizes="112px"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <Link
                        href={`/products/${product.slug}`}
                        className="block font-sans text-base font-semibold tracking-[-0.015em] text-ink transition hover:opacity-70 sm:text-lg"
                      >
                        {product.name}
                      </Link>
                      {product.volume ? (
                        <p className="mt-1 text-xs text-muted">
                          {product.volume}
                        </p>
                      ) : null}
                    </div>

                    <p className="mt-3 text-base font-semibold tabular-nums text-ink">
                      {formatNaira(product.price * quantity)}
                      <span className="mt-0.5 block text-xs font-normal text-muted sm:ml-2 sm:mt-0 sm:inline">
                        (<ProductPrice product={product} />
                        {quantity > 1 ? " each" : ""})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0 sm:self-center">
                  <QuantityStepper
                    value={quantity}
                    onChange={(next) => setQuantity(product.id, next)}
                    label=""
                    compact
                    max={Math.max(1, product.stock ?? 1)}
                    endSlot={
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="flex h-full items-center px-3.5 text-xs font-medium text-muted transition hover:bg-paper-2 hover:text-ink sm:px-4"
                      >
                        Remove
                      </button>
                    }
                  />
                </div>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-3xl bg-paper-2 p-6 sm:p-8 lg:sticky lg:top-24">
            <p className={ui.eyebrowPlain}>Order summary</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatNaira(subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Delivery</dt>
                <dd className="text-muted">Calculated at checkout</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-4 text-base font-semibold text-ink">
                <dt>Estimated total</dt>
                <dd className="tabular-nums">{formatNaira(subtotal)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className={`${ui.btnPrimary} group mt-6 w-full`}
            >
              <span>Proceed to checkout</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </Link>

            <Link
              href="/shop"
              className="mt-3 flex min-h-10 w-full items-center justify-center text-xs font-medium text-neutral-600 underline-offset-4 transition hover:text-ink hover:underline"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
