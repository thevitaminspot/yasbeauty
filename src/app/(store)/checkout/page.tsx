"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PaymentOverlay } from "@/components/checkout/payment-overlay";
import { PageHeader } from "@/components/page-header";
import { QuantityStepper } from "@/components/quantity-stepper";
import { Spinner } from "@/components/ui/spinner";
import { formatNaira } from "@/lib/format";
import { useCart } from "@/context/cart-context";
import type {
  DeliverySettings,
  DeliveryZone,
} from "@/lib/delivery-types";
import { openPaystackCheckout } from "@/lib/paystack-popup";
import { ui } from "@/lib/ui";

type PayPhase =
  | "idle"
  | "preparing"
  | "awaiting_payment"
  | "confirming";

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, subtotal, setQuantity, removeItem, ready } = useCart();
  const [phase, setPhase] = useState<PayPhase>("idle");
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [zone, setZone] = useState<DeliveryZone>("abuja");
  const [areaId, setAreaId] = useState("");
  const [areaQuery, setAreaQuery] = useState("");
  const submittingRef = useRef(false);

  const busy = phase !== "idle";

  useEffect(() => {
    fetch("/api/delivery")
      .then((r) => r.json())
      .then((data: DeliverySettings) => {
        const areas = [...(data.abujaAreas ?? [])].sort((a, b) =>
          a.name.localeCompare(b.name, "en"),
        );
        const next = { ...data, abujaAreas: areas };
        setSettings(next);
        setAreaId((current) =>
          current && areas.some((a) => a.id === current)
            ? current
            : (areas[0]?.id ?? ""),
        );
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!busy) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [busy]);

  const deliveryFee = useMemo(() => {
    if (!settings) return 0;
    if (zone === "abuja") {
      return (
        settings.abujaAreas.find((a) => a.id === areaId)?.price ??
        settings.abujaAreas[0]?.price ??
        0
      );
    }
    if (zone === "nigeria") return settings.outOfAbujaPrice;
    return settings.internationalPrice;
  }, [settings, zone, areaId]);

  const total = subtotal + deliveryFee;
  const stockBlocked = lines.some((l) => {
    const raw = l.product.stock;
    if (typeof raw !== "number" || !Number.isFinite(raw)) return false;
    return raw <= 0 || l.quantity > raw;
  });

  const filteredAreas = useMemo(() => {
    if (!settings) return [];
    const q = areaQuery.trim().toLowerCase();
    if (!q) return settings.abujaAreas;
    return settings.abujaAreas.filter((area) =>
      area.name.toLowerCase().includes(q),
    );
  }, [settings, areaQuery]);

  const selectedArea = settings?.abujaAreas.find((a) => a.id === areaId);

  if (!ready) {
    return (
      <div className={ui.pageShell} aria-busy>
        <div className="h-10 w-44 animate-pulse rounded-full bg-paper-2" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="h-80 animate-pulse rounded-3xl bg-paper-2" />
          <div className="h-80 animate-pulse rounded-3xl bg-paper-2" />
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl bg-paper-2 px-6 py-12 text-center sm:px-10 sm:py-16">
          <p className={ui.eyebrow}>Checkout</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink">
            Nothing to check out yet.
          </h1>
          <p className="mt-3 text-sm text-neutral-600">
            Add pigments, aftercare, or kits to your bag before checking out.
          </p>
          <Link href="/shop" className={`${ui.btnPrimary} group mt-8`}>
            <span>Go to shop</span>
            <span className={ui.ctaArrowCircle} aria-hidden>
              →
            </span>
          </Link>
        </div>
      </div>
    );
  }

  function unlockCheckout(message?: string) {
    submittingRef.current = false;
    setPhase("idle");
    if (message) setError(message);
  }

  async function startPaystack(form: HTMLFormElement) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError("");
    setPhase("preparing");

    try {
      const formData = new FormData(form);
      const email = String(formData.get("email") ?? "").trim();
      if (!email) {
        unlockCheckout("Email is required for card payments.");
        return;
      }
      if (zone === "abuja" && !areaId) {
        unlockCheckout("Choose an Abuja delivery area.");
        return;
      }

      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: String(formData.get("name") ?? ""),
          phone: String(formData.get("phone") ?? ""),
          city: String(formData.get("city") ?? ""),
          address: String(formData.get("address") ?? ""),
          notes: String(formData.get("notes") ?? ""),
          deliveryZone: zone,
          deliveryAreaId: zone === "abuja" ? areaId : undefined,
          lines: lines.map((l) => ({
            id: l.product.id,
            quantity: l.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        authorizationUrl?: string;
        accessCode?: string;
        reference?: string;
        error?: string;
      };

      if (!res.ok || (!data.accessCode && !data.authorizationUrl)) {
        unlockCheckout(data.error ?? "Could not start Paystack checkout.");
        return;
      }

      const reference = data.reference ?? "";
      const goToComplete = (ref: string) => {
        setPhase("confirming");
        router.push(
          `/checkout/complete?reference=${encodeURIComponent(ref)}`,
        );
      };

      if (data.accessCode) {
        setPhase("awaiting_payment");
        try {
          await openPaystackCheckout(data.accessCode, {
            onSuccess: (transaction) => {
              goToComplete(transaction.reference || reference);
            },
            onCancel: () => {
              unlockCheckout(
                "Payment cancelled. Your bag is still here when you’re ready.",
              );
            },
            onError: (err) => {
              unlockCheckout(
                err.message || "Paystack could not open. Please try again.",
              );
            },
          });
          return;
        } catch {
          if (data.authorizationUrl) {
            setPhase("confirming");
            window.location.assign(data.authorizationUrl);
            return;
          }
          unlockCheckout("Could not open Paystack. Please try again.");
          return;
        }
      }

      setPhase("confirming");
      window.location.assign(data.authorizationUrl!);
    } catch {
      unlockCheckout("Network error. Please try again.");
    }
  }

  const zoneOptions: { value: DeliveryZone; label: string; hint: string }[] = [
    {
      value: "abuja",
      label: "Abuja",
      hint: settings
        ? `From ${formatNaira(
            Math.min(...settings.abujaAreas.map((a) => a.price)),
          )}`
        : "Local areas",
    },
    {
      value: "nigeria",
      label: "Outside Abuja",
      hint: settings
        ? formatNaira(settings.outOfAbujaPrice)
        : "Elsewhere in Nigeria",
    },
    {
      value: "international",
      label: "International",
      hint: settings
        ? formatNaira(settings.internationalPrice)
        : "Worldwide shipping",
    },
  ];

  const overlay =
    phase === "preparing" ? (
      <PaymentOverlay
        title="Preparing payment"
        message="Creating a secure Paystack session. Don’t close this tab."
      />
    ) : phase === "confirming" ? (
      <PaymentOverlay
        title="Confirming payment"
        message="Hang tight while we verify your payment with Paystack."
      />
    ) : null;

  return (
    <div className="bg-paper">
      <div className={ui.pageShell}>
        {overlay}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader
            eyebrow="Checkout"
            title="Complete"
            titleMuted="your order."
            lede="Enter your delivery details, select your zone, and pay securely with Paystack."
          />
          <Link href="/cart" className={ui.btnGhost}>
            ← Back to bag
          </Link>
        </div>

        <form
          id="checkout-form"
          className="mt-10 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10"
          aria-busy={busy}
          onSubmit={(e) => {
            e.preventDefault();
            void startPaystack(e.currentTarget);
          }}
        >
          <fieldset
            disabled={busy}
            className="order-2 min-w-0 space-y-6 border-0 p-0 disabled:opacity-60 lg:order-1"
          >
            {/* Contact details */}
            <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
              <p className={ui.eyebrowPlain}>01 · Contact details</p>
              <div className="mt-5 space-y-5">
                <label className={ui.fieldLabel} htmlFor="name">
                  Full name
                  <input
                    id="name"
                    name="name"
                    required
                    autoComplete="name"
                    className={ui.fieldInput}
                  />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={ui.fieldLabel} htmlFor="email">
                    Email
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      className={ui.fieldInput}
                    />
                  </label>
                  <label className={ui.fieldLabel} htmlFor="phone">
                    Phone
                    <input
                      id="phone"
                      name="phone"
                      required
                      type="tel"
                      autoComplete="tel"
                      className={ui.fieldInput}
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* Delivery zone & address */}
            <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
              <p className={ui.eyebrowPlain}>02 · Delivery & address</p>

              <div className="mt-5 space-y-6">
                <div>
                  <p className={ui.fieldLabel}>Delivery zone</p>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                    {zoneOptions.map((option) => {
                      const active = zone === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`flex min-h-14 cursor-pointer flex-col justify-between gap-1 rounded-2xl border px-4 py-3 text-sm transition-all duration-200 ${
                            active
                              ? "border-ink bg-ink text-paper"
                              : "border-line bg-white text-ink hover:border-neutral-400 hover:bg-paper-2/60"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{option.label}</span>
                            <input
                              type="radio"
                              name="deliveryZone"
                              value={option.value}
                              checked={active}
                              onChange={() => setZone(option.value)}
                              className="sr-only"
                            />
                            <span
                              className={`inline-block size-2 rounded-full ${
                                active ? "bg-white" : "border border-neutral-300"
                              }`}
                              aria-hidden
                            />
                          </span>
                          <span
                            className={`text-xs tabular-nums ${
                              active ? "text-neutral-300" : "text-muted"
                            }`}
                          >
                            {option.hint}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {zone === "abuja" && settings ? (
                  <div className="space-y-3 rounded-2xl bg-paper-2 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={ui.fieldLabel}>Abuja area</p>
                      {selectedArea ? (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-medium tabular-nums text-ink">
                          {selectedArea.name} · {formatNaira(selectedArea.price)}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-red-600">
                          Choose an Abuja area
                        </span>
                      )}
                    </div>

                    <input
                      type="search"
                      value={areaQuery}
                      onChange={(e) => setAreaQuery(e.target.value)}
                      placeholder="Search area — e.g. Jabi, Gwarinpa, Wuse"
                      className={ui.fieldInput}
                      aria-label="Search Abuja areas"
                      autoComplete="off"
                    />
                    <input type="hidden" name="deliveryAreaId" value={areaId} />

                    <div
                      className="max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-line bg-white p-1.5"
                      role="listbox"
                      aria-label="Abuja areas"
                    >
                      {filteredAreas.length === 0 ? (
                        <p className="px-3 py-4 text-sm text-muted">
                          No areas match “{areaQuery}”.
                        </p>
                      ) : (
                        filteredAreas.map((area) => {
                          const active = area.id === areaId;
                          return (
                            <button
                              key={area.id}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => setAreaId(area.id)}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                                active
                                  ? "bg-ink text-paper"
                                  : "text-ink hover:bg-paper-2"
                              }`}
                            >
                              <span className="font-medium">{area.name}</span>
                              <span
                                className={`tabular-nums ${
                                  active ? "text-neutral-300" : "text-muted"
                                }`}
                              >
                                {formatNaira(area.price)}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-5 border-t border-line pt-5">
                  <label className={ui.fieldLabel} htmlFor="city">
                    City
                    <input
                      id="city"
                      name="city"
                      required
                      autoComplete="address-level2"
                      defaultValue="Abuja"
                      className={ui.fieldInput}
                    />
                  </label>
                  <label className={ui.fieldLabel} htmlFor="address">
                    Delivery address
                    <textarea
                      id="address"
                      name="address"
                      required
                      rows={3}
                      autoComplete="street-address"
                      className={ui.fieldInput}
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* Order notes */}
            <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
              <p className={ui.eyebrowPlain}>03 · Order notes</p>
              <label className={`${ui.fieldLabel} mt-4`} htmlFor="notes">
                Notes{" "}
                <span className="font-normal text-muted">(optional)</span>
                <textarea
                  id="notes"
                  name="notes"
                  rows={2}
                  placeholder="Trainer bulk, landmark, gate code…"
                  className={ui.fieldInput}
                />
              </label>
            </section>
          </fieldset>

          <aside className="order-1 h-fit rounded-3xl bg-paper-2 p-6 sm:p-8 lg:sticky lg:top-24 lg:order-2">
            <div className="flex items-center justify-between gap-2">
              <p className={ui.eyebrowPlain}>Your order</p>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium tabular-nums text-neutral-700">
                {lines.reduce((s, l) => s + l.quantity, 0)} items
              </span>
            </div>

            <ul className="mt-5 divide-y divide-line text-sm">
              {lines.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="min-w-0 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex gap-3.5">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-sans text-sm font-semibold leading-snug text-ink">
                          {product.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {product.volume}
                          {quantity > 1
                            ? ` · ${formatNaira(product.price)} each`
                            : null}
                        </p>
                      </div>
                      <span className="shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-ink">
                        {formatNaira(product.price * quantity)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <QuantityStepper
                      value={quantity}
                      onChange={(next) => setQuantity(product.id, next)}
                      label=""
                      compact
                      disabled={busy}
                      max={Math.max(
                        1,
                        typeof product.stock === "number" ? product.stock : 99,
                      )}
                      endSlot={
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removeItem(product.id)}
                          className="flex h-full items-center px-3.5 text-xs font-medium text-muted transition hover:bg-paper-2 hover:text-ink disabled:opacity-50"
                        >
                          Remove
                        </button>
                      }
                    />
                  </div>
                  {typeof product.stock === "number" && product.stock <= 0 ? (
                    <p className="mt-2 text-xs font-medium text-red-600">
                      Out of stock
                    </p>
                  ) : typeof product.stock === "number" &&
                    quantity > product.stock ? (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      Only {product.stock} left
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatNaira(subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Delivery</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatNaira(deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-4 text-lg font-semibold text-ink">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatNaira(total)}</dd>
              </div>
            </dl>

            {stockBlocked ? (
              <p
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                role="alert"
              >
                Update quantities for out-of-stock items before paying.
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy || !settings || stockBlocked}
              className={`${ui.btnPrimary} group mt-6 w-full gap-3`}
            >
              {busy ? (
                <>
                  <Spinner className="h-4 w-4 text-white" label="Processing" />
                  <span>
                    {phase === "preparing"
                      ? "Preparing…"
                      : phase === "awaiting_payment"
                        ? "Complete payment…"
                        : "Confirming…"}
                  </span>
                </>
              ) : (
                <>
                  <span>Pay {formatNaira(total)}</span>
                  <span className={ui.ctaArrowCircle} aria-hidden>
                    →
                  </span>
                </>
              )}
            </button>

            {error ? (
              <p
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Secured by Paystack. Products are for professional use only.
              Delivery is included in the total above.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
