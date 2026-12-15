import "server-only";
import { eq, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { readFile, writeFile } from "fs/promises";
import { catalogBase } from "@/lib/catalog-base";
import { getDb, isDatabaseConfigured } from "@/db";
import { products as productsTable } from "@/db/schema";
import { productsFilePath } from "@/lib/data-paths";
import type { Product } from "@/lib/product-types";

const DEFAULT_STOCK = 24;

const catalogOrder = new Map(
  catalogBase.map((item, index) => [item.id, index]),
);

/** Shop / catalog order: lips → brows → aftercare → kits (catalogBase sequence). */
function sortByCatalogOrder(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const ai = catalogOrder.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const bi = catalogOrder.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    if (ai !== bi) return ai - bi;
    return a.name.localeCompare(b.name, "en");
  });
}

function seedProducts(): Product[] {
  return catalogBase.map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    category: item.category,
    price: item.defaultPrice,
    volume: item.volume,
    stock: DEFAULT_STOCK,
    isActive: true,
    tagline: item.tagline,
    description: item.description,
    image: item.image,
    images: item.images.length ? item.images : [item.image],
    featured: item.featured,
    bestseller: item.bestseller,
    shade: item.shade,
    ingredients: item.ingredients,
    usage: item.usage,
    cautions: item.cautions,
  }));
}

function normalizeProduct(product: Product): Product {
  const rawStock = product.stock;
  // Missing stock (legacy JSON / old cart snapshots) ≠ sold out.
  const stock =
    rawStock === undefined || rawStock === null || rawStock === ("" as never)
      ? DEFAULT_STOCK
      : Math.max(0, Math.round(Number(rawStock)));
  return {
    ...product,
    stock: Number.isFinite(stock) ? stock : DEFAULT_STOCK,
    isActive: product.isActive !== false,
    images: product.images?.length ? product.images : [product.image],
  };
}

function rowToProduct(row: typeof productsTable.$inferSelect): Product {
  return normalizeProduct({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    price: row.price,
    wasPrice: row.wasPrice ?? undefined,
    volume: row.volume,
    stock: row.stock ?? 0,
    isActive: row.isActive !== false,
    tagline: row.tagline,
    description: row.description,
    image: row.image,
    images: row.images ?? [],
    featured: row.featured || undefined,
    bestseller: row.bestseller || undefined,
    shade: row.shade ?? undefined,
    ingredients: row.ingredients,
    usage: row.usage,
    cautions: row.cautions ?? [],
  });
}

function productToRow(product: Product) {
  const normalized = normalizeProduct(product);
  const wasPrice =
    typeof normalized.wasPrice === "number" &&
    Number.isFinite(normalized.wasPrice) &&
    normalized.wasPrice > normalized.price
      ? Math.round(normalized.wasPrice)
      : null;
  return {
    id: normalized.id,
    slug: normalized.slug,
    name: normalized.name,
    category: normalized.category,
    price: normalized.price,
    wasPrice,
    volume: normalized.volume,
    stock: normalized.stock,
    isActive: normalized.isActive !== false,
    tagline: normalized.tagline,
    description: normalized.description,
    image: normalized.image,
    images: normalized.images,
    featured: Boolean(normalized.featured),
    bestseller: Boolean(normalized.bestseller),
    shade: normalized.shade ?? null,
    ingredients: normalized.ingredients,
    usage: normalized.usage,
    cautions: normalized.cautions,
    updatedAt: new Date(),
  };
}
async function ensureProductsSeeded(): Promise<Product[]> {
  const db = getDb();
  const existing = await db.select().from(productsTable);
  const seeded = seedProducts();
  const seedById = new Map(seeded.map((product) => [product.id, product]));

  if (existing.length > 0) {
    let mutated = false;
    const have = new Set(existing.map((row) => row.id));
    const missing = seeded.filter((product) => !have.has(product.id));
    if (missing.length > 0) {
      await db.insert(productsTable).values(missing.map(productToRow));
      mutated = true;
    }

    // Refresh catalog imagery / copy for seed-owned SKUs without clobbering stock/price.
    for (const row of existing) {
      const seed = seedById.get(row.id);
      if (!seed) continue;
      const nextImages = seed.images.length ? seed.images : [seed.image];
      const imagesChanged =
        row.image !== seed.image ||
        JSON.stringify(row.images ?? []) !== JSON.stringify(nextImages) ||
        row.tagline !== seed.tagline ||
        row.description !== seed.description ||
        row.volume !== seed.volume ||
        row.shade !== (seed.shade ?? null) ||
        Boolean(row.featured) !== Boolean(seed.featured) ||
        Boolean(row.bestseller) !== Boolean(seed.bestseller);
      if (!imagesChanged) continue;
      mutated = true;
      await db
        .update(productsTable)
        .set({
          image: seed.image,
          images: nextImages,
          tagline: seed.tagline,
          description: seed.description,
          volume: seed.volume,
          shade: seed.shade ?? null,
          featured: Boolean(seed.featured),
          bestseller: Boolean(seed.bestseller),
          ingredients: seed.ingredients,
          usage: seed.usage,
          cautions: seed.cautions,
          updatedAt: new Date(),
        })
        .where(eq(productsTable.id, row.id));
    }

    const finalRows = mutated
      ? await db.select().from(productsTable)
      : existing;
    return sortByCatalogOrder(finalRows.map(rowToProduct));
  }

  await db.insert(productsTable).values(seeded.map(productToRow));
  return seeded;
}

async function readProductsFile(): Promise<Product[]> {
  try {
    const raw = await readFile(productsFilePath, "utf8");
    const parsed = JSON.parse(raw) as Product[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = seedProducts();
      await writeProductsFile(seeded);
      return seeded;
    }
    const seeded = seedProducts();
    const seedById = new Map(seeded.map((product) => [product.id, product]));
    const normalized = parsed.map((product) => {
      const seed = seedById.get(product.id);
      const base = normalizeProduct({
        ...product,
        stock:
          typeof product.stock === "number" ? product.stock : DEFAULT_STOCK,
      });
      if (!seed) return base;
      return normalizeProduct({
        ...base,
        image: seed.image,
        images: seed.images.length ? seed.images : [seed.image],
        tagline: seed.tagline,
        description: seed.description,
        volume: seed.volume,
        shade: seed.shade,
        featured: seed.featured,
        bestseller: seed.bestseller,
        ingredients: seed.ingredients,
        usage: seed.usage,
        cautions: seed.cautions,
        name: seed.name,
        slug: seed.slug,
        category: seed.category,
      });
    });
    const have = new Set(normalized.map((product) => product.id));
    const missing = seeded.filter((product) => !have.has(product.id));
    if (missing.length > 0) {
      const merged = sortByCatalogOrder([...normalized, ...missing]);
      await writeProductsFile(merged);
      return merged;
    }
    const ordered = sortByCatalogOrder(normalized);
    await writeProductsFile(ordered);
    return ordered;
  } catch {
    const seeded = seedProducts();
    await writeProductsFile(seeded);
    return seeded;
  }
}

async function writeProductsFile(products: Product[]): Promise<void> {
  await writeFile(
    productsFilePath,
    `${JSON.stringify(products, null, 2)}\n`,
    "utf8",
  );
}

export async function readProducts(): Promise<Product[]> {
  if (isDatabaseConfigured()) {
    return sortByCatalogOrder(await ensureProductsSeeded());
  }
  return sortByCatalogOrder(await readProductsFile());
}

export async function writeProducts(products: Product[]): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    if (products.length > 0) {
      await db.batch([
        db.delete(productsTable),
        db.insert(productsTable).values(products.map(productToRow)),
      ]);
    } else {
      await db.delete(productsTable);
    }
    return;
  }
  await writeProductsFile(products);
}

export async function upsertProduct(product: Product): Promise<Product> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const row = productToRow(product);
    const update = {
      slug: row.slug,
      name: row.name,
      category: row.category,
      price: row.price,
      wasPrice: row.wasPrice,
      volume: row.volume,
      stock: row.stock,
      isActive: row.isActive,
      tagline: row.tagline,
      description: row.description,
      image: row.image,
      images: row.images,
      featured: row.featured,
      bestseller: row.bestseller,
      shade: row.shade,
      ingredients: row.ingredients,
      usage: row.usage,
      cautions: row.cautions,
      updatedAt: row.updatedAt,
    };
    await db
      .insert(productsTable)
      .values(row)
      .onConflictDoUpdate({
        target: productsTable.id,
        set: update,
      });
    return {
      ...product,
      wasPrice: row.wasPrice ?? undefined,
    };
  }

  const products = await readProductsFile();
  const index = products.findIndex((p) => p.id === product.id);
  const next = {
    ...product,
    wasPrice:
      typeof product.wasPrice === "number" &&
      product.wasPrice > product.price
        ? product.wasPrice
        : undefined,
  };
  if (index >= 0) products[index] = next;
  else products.unshift(next);
  await writeProductsFile(products);
  return next;
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const removed = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    return removed.length > 0;
  }

  const products = await readProductsFile();
  const next = products.filter((p) => p.id !== id);
  if (next.length === products.length) return false;
  await writeProductsFile(next);
  return true;
}

/** Atomically reduce remaining stock after a paid order. Never goes below zero. */
export async function decrementStock(
  items: { id: string; quantity: number }[],
): Promise<void> {
  if (!items.length) return;

  const totals = new Map<string, number>();
  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!item.id || !Number.isFinite(qty) || qty <= 0) continue;
    totals.set(item.id, (totals.get(item.id) ?? 0) + qty);
  }
  if (totals.size === 0) return;

  if (isDatabaseConfigured()) {
    const db = getDb();
    for (const [id, qty] of totals) {
      await db
        .update(productsTable)
        .set({
          stock: sql`GREATEST(0, ${productsTable.stock} - ${qty})`,
          updatedAt: new Date(),
        })
        .where(eq(productsTable.id, id));
    }
    try {
      revalidateTag("catalog-products", { expire: 0 });
    } catch {
      // Outside Next.js request context (e.g. CLI scripts)
    }
    return;
  }

  const products = await readProductsFile();
  let changed = false;
  const next = products.map((product) => {
    const sold = totals.get(product.id) ?? 0;
    if (!sold) return product;
    changed = true;
    return {
      ...product,
      stock: Math.max(0, product.stock - sold),
    };
  });
  if (changed) {
    await writeProductsFile(next);
    try {
      revalidateTag("catalog-products", { expire: 0 });
    } catch {
      // Outside Next.js request context
    }
  }
}

export async function toggleProductActive(
  id: string,
): Promise<{ ok: true; isActive: boolean } | { ok: false; error: string }> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [current] = await db
      .select({ id: productsTable.id, isActive: productsTable.isActive })
      .from(productsTable)
      .where(eq(productsTable.id, id))
      .limit(1);
    if (!current) return { ok: false, error: "Product not found." };
    const nextActive = !(current.isActive !== false);
    await db
      .update(productsTable)
      .set({ isActive: nextActive, updatedAt: new Date() })
      .where(eq(productsTable.id, id));
    return { ok: true, isActive: nextActive };
  }

  const products = await readProductsFile();
  const index = products.findIndex((p) => p.id === id);
  if (index < 0) return { ok: false, error: "Product not found." };
  const nextActive = !(products[index].isActive !== false);
  products[index] = { ...products[index], isActive: nextActive };
  await writeProductsFile(products);
  return { ok: true, isActive: nextActive };
}

export async function updateProductStock(
  id: string,
  stock: number,
): Promise<{ ok: true; stock: number } | { ok: false; error: string }> {
  const safeStock = Math.max(0, Math.round(stock));
  if (isDatabaseConfigured()) {
    const db = getDb();
    const updated = await db
      .update(productsTable)
      .set({ stock: safeStock, updatedAt: new Date() })
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    if (updated.length === 0) return { ok: false, error: "Product not found." };
    return { ok: true, stock: safeStock };
  }

  const products = await readProductsFile();
  const index = products.findIndex((p) => p.id === id);
  if (index < 0) return { ok: false, error: "Product not found." };
  products[index] = { ...products[index], stock: safeStock };
  await writeProductsFile(products);
  return { ok: true, stock: safeStock };
}
