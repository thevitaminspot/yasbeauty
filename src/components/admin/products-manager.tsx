"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  deleteProduct,
  saveProduct,
  toggleProductActive,
  updateProductStock,
} from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
  adminPillTab,
  adminPillTabActive,
  adminPillTabIdle,
  adminPrimaryBtn,
} from "@/components/admin/form-styles";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { PaginatedTableWrap } from "@/components/admin/paginated-table-wrap";
import { AdminEmptyState, AdminPanel } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { ProductPrice } from "@/components/service-price";
import { digitsOnly } from "@/lib/digits-input";
import type { Product, ProductCategory } from "@/lib/product-types";

const categories: { value: ProductCategory; label: string }[] = [
  { value: "lip-pigments", label: "Lip pigments" },
  { value: "brow-pigments", label: "Brow pigments" },
  { value: "aftercare", label: "Aftercare" },
  { value: "kits", label: "Brow & lash kits" },
];

export type ProductFilterTab = "all" | "active" | "hidden" | "low_stock";

type Draft = {
  id?: string;
  name: string;
  slug: string;
  category: ProductCategory;
  price: string;
  wasPrice: string;
  volume: string;
  stock: string;
  isActive: boolean;
  tagline: string;
  description: string;
  image: string;
  shade: string;
  ingredients: string;
  usage: string;
  cautionsText: string;
  featured: boolean;
  bestseller: boolean;
};

function emptyDraft(): Draft {
  return {
    name: "",
    slug: "",
    category: "lip-pigments",
    price: "18500",
    wasPrice: "",
    volume: "10ml",
    stock: "24",
    isActive: true,
    tagline: "",
    description: "",
    image: "",
    shade: "",
    ingredients: "",
    usage: "",
    cautionsText: "For professional use only.",
    featured: false,
    bestseller: false,
  };
}

function fromProduct(product: Product): Draft {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: String(product.price),
    wasPrice:
      typeof product.wasPrice === "number" ? String(product.wasPrice) : "",
    volume: product.volume,
    stock: String(product.stock ?? 0),
    isActive: product.isActive !== false,
    tagline: product.tagline,
    description: product.description,
    image: product.image,
    shade: product.shade ?? "",
    ingredients: product.ingredients,
    usage: product.usage,
    cautionsText: product.cautions.join("\n"),
    featured: Boolean(product.featured),
    bestseller: Boolean(product.bestseller),
  };
}

function stockLabel(stock: number) {
  if (stock <= 0) return "Out of stock";
  if (stock === 1) return "1 left";
  return `${stock} left`;
}

function stockBadgeClass(stock: number) {
  if (stock <= 0) return "border-red-200 bg-red-50 text-red-700";
  if (stock <= 5) return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-line bg-paper-2 text-neutral-700";
}

function categoryLabel(category: ProductCategory) {
  return categories.find((c) => c.value === category)?.label ?? category;
}

const compactBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

const compactDangerBtn =
  "inline-flex items-center justify-center rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] text-neutral-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";

export function ProductsManager({
  products,
  initialTab = "all",
}: {
  products: Product[];
  initialTab?: ProductFilterTab;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ProductFilterTab>(initialTab);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const counts = useMemo(
    () => ({
      all: products.length,
      active: products.filter((p) => p.isActive !== false).length,
      hidden: products.filter((p) => p.isActive === false).length,
      low_stock: products.filter((p) => p.stock <= 5).length,
    }),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (
        q &&
        !`${p.name} ${p.slug} ${p.category} ${p.tagline}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (tab === "active") return p.isActive !== false;
      if (tab === "hidden") return p.isActive === false;
      if (tab === "low_stock") return p.stock <= 5;
      return true;
    });
  }, [products, query, tab]);

  const pagination = usePaginatedList(filtered, `${tab}:${query}`);

  function openCreate() {
    setMessage("");
    setFormError("");
    setImageUploading(false);
    setDraft(emptyDraft());
  }

  function openEdit(product: Product) {
    setMessage("");
    setFormError("");
    setImageUploading(false);
    setDraft(fromProduct(product));
  }

  function closeDraft() {
    if (pending || imageUploading) return;
    setFormError("");
    setDraft(null);
  }

  function save() {
    if (!draft || imageUploading) return;
    if (!draft.image.trim()) {
      setFormError("Upload a product image before saving.");
      return;
    }
    const snapshot = draft;
    setFormError("");
    start(async () => {
      try {
        const result = await saveProduct({
          id: snapshot.id,
          name: snapshot.name,
          slug: snapshot.slug,
          category: snapshot.category,
          price: Number(snapshot.price),
          wasPrice:
            snapshot.wasPrice.trim() === "" ? null : Number(snapshot.wasPrice),
          volume: snapshot.volume,
          stock: Number(snapshot.stock),
          isActive: snapshot.isActive,
          tagline: snapshot.tagline,
          description: snapshot.description,
          image: snapshot.image,
          shade: snapshot.shade,
          ingredients: snapshot.ingredients,
          usage: snapshot.usage,
          cautionsText: snapshot.cautionsText,
          featured: snapshot.featured,
          bestseller: snapshot.bestseller,
        });
        if (!result.ok) {
          setFormError(result.error);
          return;
        }
        setMessage(snapshot.id ? "Product updated." : "Product added.");
        setDraft(null);
        router.refresh();
      } catch (err) {
        console.error("[admin] saveProduct failed:", err);
        setFormError("Could not save product. Check your connection and try again.");
      }
    });
  }

  function remove(product: Product) {
    setMessage("");
    setDeleteError("");
    start(async () => {
      try {
        const result = await deleteProduct(product.id);
        if (!result.ok) {
          setDeleteError(result.error);
          return;
        }
        if (draft?.id === product.id) setDraft(null);
        setDeleteTarget(null);
        setMessage(`${product.name} deleted.`);
        router.refresh();
      } catch (err) {
        console.error("[admin] deleteProduct failed:", err);
        setDeleteError("Could not delete product. Check your connection and try again.");
      }
    });
  }

  function handleToggleActive(product: Product) {
    setMessage("");
    start(async () => {
      try {
        const result = await toggleProductActive(product.id);
        if (!result.ok) {
          setMessage(result.error);
          return;
        }
        setMessage(
          `${product.name} is now ${result.isActive ? "visible in the store" : "hidden"}.`,
        );
        router.refresh();
      } catch (err) {
        console.error("[admin] toggleProductActive failed:", err);
        setMessage("Could not update product visibility. Try again.");
      }
    });
  }

  function handleAdjustStock(product: Product, nextStock: number) {
    if (nextStock < 0) return;
    setMessage("");
    start(async () => {
      try {
        const result = await updateProductStock(product.id, nextStock);
        if (!result.ok) {
          setMessage(result.error);
          return;
        }
        setMessage(`Stock updated for ${product.name} (${result.stock} units).`);
        router.refresh();
      } catch (err) {
        console.error("[admin] updateProductStock failed:", err);
        setMessage("Could not update stock. Try again.");
      }
    });
  }

  const filterTabs: {
    id: ProductFilterTab;
    label: string;
    count: number;
    attention?: boolean;
  }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "active", label: "Active", count: counts.active },
    { id: "hidden", label: "Hidden", count: counts.hidden },
    {
      id: "low_stock",
      label: "Low stock",
      count: counts.low_stock,
      attention: counts.low_stock > 0,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products…"
          aria-label="Search products"
          className={`${adminField} mt-0! w-full max-w-sm`}
        />
        <button type="button" onClick={openCreate} className={adminPrimaryBtn}>
          Add product
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filterTabs.map((item) => {
          const active = tab === item.id;
          const attentionStyle =
            !active && item.attention
              ? "border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-400"
              : "";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`${adminPillTab} ${
                active
                  ? adminPillTabActive
                  : attentionStyle || adminPillTabIdle
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`tabular-nums ${
                  active
                    ? "text-paper/75"
                    : item.attention
                      ? "text-amber-700"
                      : "text-muted"
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {message ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
        >
          {message}
        </p>
      ) : null}

      <Modal
        open={Boolean(draft)}
        onClose={closeDraft}
        title={draft?.id ? "Edit product" : "New product"}
        size="xl"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              className={adminGhostBtn}
              disabled={pending || imageUploading}
              onClick={closeDraft}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending || imageUploading || !draft}
              onClick={save}
              className={adminPrimaryBtn}
            >
              {imageUploading
                ? "Uploading image…"
                : pending
                  ? "Saving…"
                  : "Save product"}
            </button>
          </div>
        }
      >
        {draft ? (
          <div className="grid gap-4 md:grid-cols-2">
            <ImageUploadField
              value={draft.image}
              onChange={(image) =>
                setDraft((prev) => (prev ? { ...prev, image } : prev))
              }
              onUploadingChange={setImageUploading}
            />
            <label className={adminLabel}>
              Name
              <input
                className={adminField}
                value={draft.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, name } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Slug
              <input
                className={adminField}
                value={draft.slug}
                placeholder="auto from name"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(e) => {
                  const slug = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, slug } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Category
              <select
                className={adminField}
                value={draft.category}
                onChange={(e) => {
                  const category = e.target.value as ProductCategory;
                  setDraft((prev) => (prev ? { ...prev, category } : prev));
                }}
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={adminLabel}>
              Price (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.price}
                onChange={(e) => {
                  const price = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, price } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Slash / was price (₦)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.wasPrice}
                placeholder="e.g. 45000"
                onChange={(e) => {
                  const wasPrice = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, wasPrice } : prev));
                }}
              />
              <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-muted">
                Old price shown struck through. Must be higher than Price.
              </span>
            </label>
            <label className={adminLabel}>
              Volume
              <input
                className={adminField}
                value={draft.volume}
                onChange={(e) => {
                  const volume = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, volume } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Units remaining
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${adminField} tabular-nums`}
                value={draft.stock}
                onChange={(e) => {
                  const stock = digitsOnly(e.target.value);
                  setDraft((prev) => (prev ? { ...prev, stock } : prev));
                }}
              />
            </label>
            <label className={adminLabel}>
              Shade
              <input
                className={adminField}
                value={draft.shade}
                onChange={(e) => {
                  const shade = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, shade } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Tagline
              <input
                className={adminField}
                value={draft.tagline}
                onChange={(e) => {
                  const tagline = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, tagline } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Description
              <textarea
                rows={3}
                className={adminField}
                value={draft.description}
                onChange={(e) => {
                  const description = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, description } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Ingredients
              <textarea
                rows={2}
                className={adminField}
                value={draft.ingredients}
                onChange={(e) => {
                  const ingredients = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, ingredients } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Usage
              <textarea
                rows={2}
                className={adminField}
                value={draft.usage}
                onChange={(e) => {
                  const usage = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, usage } : prev));
                }}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Cautions (one per line)
              <textarea
                rows={3}
                className={adminField}
                value={draft.cautionsText}
                onChange={(e) => {
                  const cautionsText = e.target.value;
                  setDraft((prev) => (prev ? { ...prev, cautionsText } : prev));
                }}
              />
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.featured}
                onChange={(e) => {
                  const featured = e.target.checked;
                  setDraft((prev) => (prev ? { ...prev, featured } : prev));
                }}
              />
              Featured
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.bestseller}
                onChange={(e) => {
                  const bestseller = e.target.checked;
                  setDraft((prev) => (prev ? { ...prev, bestseller } : prev));
                }}
              />
              Bestseller
            </label>
            <label className="md:col-span-2 flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.isActive}
                onChange={(e) => {
                  const isActive = e.target.checked;
                  setDraft((prev) => (prev ? { ...prev, isActive } : prev));
                }}
              />
              Active (visible in store)
            </label>
            {formError ? (
              <p
                className="md:col-span-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {formError}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {filtered.length === 0 ? (
        <AdminPanel>
          <AdminEmptyState>No products match this view.</AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap pagination={pagination.tablePaginationProps("products")}>
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((product) => {
              const isHidden = product.isActive === false;
              const isLowStock = product.stock <= 5;
              return (
                <li
                  key={product.id}
                  className={`flex flex-wrap items-center gap-4 px-5 py-4 transition ${
                    isHidden
                      ? "bg-paper-2/50 opacity-80"
                      : "hover:bg-paper-2/40"
                  }`}
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-paper-2">
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="56px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-sans text-sm font-semibold tracking-[-0.01em] text-ink">
                        {product.name}
                      </p>
                      {isHidden ? (
                        <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-neutral-600">
                          Hidden
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-emerald-700">
                          Live
                        </span>
                      )}
                      {product.featured ? (
                        <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                          Featured
                        </span>
                      ) : null}
                      {product.bestseller ? (
                        <span className="inline-flex items-center rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                          Bestseller
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                      <span>{categoryLabel(product.category)}</span>
                      <span aria-hidden className="text-neutral-300">
                        ·
                      </span>
                      <ProductPrice
                        product={product}
                        className="font-medium tabular-nums text-ink"
                      />
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className={`inline-flex items-center rounded-full border p-0.5 ${stockBadgeClass(product.stock)}`}
                    >
                      <button
                        type="button"
                        disabled={pending || product.stock <= 0}
                        onClick={() =>
                          handleAdjustStock(product, product.stock - 1)
                        }
                        className="flex size-6 items-center justify-center rounded-full text-xs font-semibold transition hover:bg-black/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label={`Reduce stock for ${product.name}`}
                        title="Reduce stock"
                      >
                        −
                      </button>
                      <span
                        className={`min-w-[4.25rem] px-1.5 text-center text-xs font-medium tabular-nums ${
                          product.stock <= 0
                            ? "text-red-700"
                            : isLowStock
                              ? "text-amber-800"
                              : "text-ink"
                        }`}
                      >
                        {stockLabel(product.stock)}
                      </span>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          handleAdjustStock(product, product.stock + 1)
                        }
                        className="flex size-6 items-center justify-center rounded-full text-xs font-semibold transition hover:bg-black/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label={`Increase stock for ${product.name}`}
                        title="Add stock"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={pending}
                      className={compactBtn}
                      onClick={() => handleToggleActive(product)}
                      title={
                        isHidden
                          ? "Make visible in store"
                          : "Hide from store"
                      }
                    >
                      {isHidden ? "Show" : "Hide"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className={compactBtn}
                      onClick={() => openEdit(product)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className={compactDangerBtn}
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget(product);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </PaginatedTableWrap>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (pending) return;
          setDeleteError("");
          setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) remove(deleteTarget);
        }}
        title="Delete this product?"
        detail={
          deleteTarget ? (
            <>
              <p className="font-medium text-ink">{deleteTarget.name}</p>
              <p className="mt-1 text-xs tabular-nums text-muted">
                <ProductPrice product={deleteTarget} /> ·{" "}
                {categoryLabel(deleteTarget.category)}
              </p>
            </>
          ) : null
        }
        description={
          <>
            This permanently removes <strong>{deleteTarget?.name}</strong> from
            the catalogue. This cannot be undone.
          </>
        }
        confirmLabel="Delete product"
        cancelLabel="Keep product"
        pending={pending}
        pendingLabel="Deleting…"
        error={deleteError || undefined}
      />
    </div>
  );
}
