"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteProduct, saveProduct } from "@/actions/admin";
import {
  adminField,
  adminGhostBtn,
  adminLabel,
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

type Draft = {
  id?: string;
  name: string;
  slug: string;
  category: ProductCategory;
  price: string;
  wasPrice: string;
  volume: string;
  stock: string;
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

export function ProductsManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.slug} ${p.category} ${p.tagline}`.toLowerCase().includes(q),
    );
  }, [products, query]);

  const pagination = usePaginatedList(filtered, query);

  function openCreate() {
    setMessage("");
    setFormError("");
    setDraft(emptyDraft());
  }

  function openEdit(product: Product) {
    setMessage("");
    setFormError("");
    setDraft(fromProduct(product));
  }

  function closeDraft() {
    if (pending) return;
    setFormError("");
    setDraft(null);
  }

  function save() {
    if (!draft) return;
    if (!draft.image.trim()) {
      setFormError("Upload a product image before saving.");
      return;
    }
    setFormError("");
    start(async () => {
      const result = await saveProduct({
        id: draft.id,
        name: draft.name,
        slug: draft.slug,
        category: draft.category,
        price: Number(draft.price),
        wasPrice: draft.wasPrice.trim() === "" ? null : Number(draft.wasPrice),
        volume: draft.volume,
        stock: Number(draft.stock),
        tagline: draft.tagline,
        description: draft.description,
        image: draft.image,
        shade: draft.shade,
        ingredients: draft.ingredients,
        usage: draft.usage,
        cautionsText: draft.cautionsText,
        featured: draft.featured,
        bestseller: draft.bestseller,
      });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setMessage(draft.id ? "Product updated." : "Product added.");
      setDraft(null);
      router.refresh();
    });
  }

  function remove(product: Product) {
    setMessage("");
    setDeleteError("");
    start(async () => {
      const result = await deleteProduct(product.id);
      if (!result.ok) {
        setDeleteError(result.error);
        return;
      }
      if (draft?.id === product.id) setDraft(null);
      setDeleteTarget(null);
      setMessage(`${product.name} deleted.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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
              disabled={pending}
              onClick={closeDraft}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending || !draft}
              onClick={save}
              className={adminPrimaryBtn}
            >
              {pending ? "Saving…" : "Save product"}
            </button>
          </div>
        }
      >
        {draft ? (
          <div className="grid gap-4 md:grid-cols-2">
            <ImageUploadField
              value={draft.image}
              onChange={(image) => setDraft({ ...draft, image })}
            />
            <label className={adminLabel}>
              Name
              <input
                className={adminField}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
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
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              />
            </label>
            <label className={adminLabel}>
              Category
              <select
                className={adminField}
                value={draft.category}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    category: e.target.value as ProductCategory,
                  })
                }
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
                onChange={(e) =>
                  setDraft({ ...draft, price: digitsOnly(e.target.value) })
                }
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
                onChange={(e) =>
                  setDraft({ ...draft, wasPrice: digitsOnly(e.target.value) })
                }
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
                onChange={(e) => setDraft({ ...draft, volume: e.target.value })}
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
                onChange={(e) =>
                  setDraft({ ...draft, stock: digitsOnly(e.target.value) })
                }
              />
            </label>
            <label className={adminLabel}>
              Shade
              <input
                className={adminField}
                value={draft.shade}
                onChange={(e) => setDraft({ ...draft, shade: e.target.value })}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Tagline
              <input
                className={adminField}
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Description
              <textarea
                rows={3}
                className={adminField}
                value={draft.description}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Ingredients
              <textarea
                rows={2}
                className={adminField}
                value={draft.ingredients}
                onChange={(e) =>
                  setDraft({ ...draft, ingredients: e.target.value })
                }
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Usage
              <textarea
                rows={2}
                className={adminField}
                value={draft.usage}
                onChange={(e) => setDraft({ ...draft, usage: e.target.value })}
              />
            </label>
            <label className={`${adminLabel} md:col-span-2`}>
              Cautions (one per line)
              <textarea
                rows={3}
                className={adminField}
                value={draft.cautionsText}
                onChange={(e) =>
                  setDraft({ ...draft, cautionsText: e.target.value })
                }
              />
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.featured}
                onChange={(e) =>
                  setDraft({ ...draft, featured: e.target.checked })
                }
              />
              Featured
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-ink"
                checked={draft.bestseller}
                onChange={(e) =>
                  setDraft({ ...draft, bestseller: e.target.checked })
                }
              />
              Bestseller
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
          <AdminEmptyState>No products match.</AdminEmptyState>
        </AdminPanel>
      ) : (
        <PaginatedTableWrap pagination={pagination.tablePaginationProps("products")}>
          <ul className="divide-y divide-line/70">
            {pagination.visible.map((product) => (
              <li
                key={product.id}
                className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-paper-2/40"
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
                <span
                  className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${stockBadgeClass(product.stock)}`}
                >
                  {stockLabel(product.stock)}
                </span>
                <div className="flex flex-wrap items-center gap-2">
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
            ))}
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
