"use server";

import { revalidatePath } from "next/cache";
import {
  revalidateCatalog,
  revalidateStudioAvailability,
  revalidateStudioDelivery,
  revalidateStudioTraining,
  slugify,
} from "@/lib/admin-catalog";
import {
  readAvailability,
  readBlockedDates,
  writeAvailability,
  writeBlockedDates,
  type AvailabilityConfig,
  type TimeSlot,
} from "@/lib/availability-store";
import {
  createCloudinaryUploadSignature,
  uploadImage,
  type CloudinaryUploadSignature,
} from "@/lib/images";
import {
  getBookingById,
  isBookingPaid,
  updateBookingStatus,
  type BookingRequest,
} from "@/lib/bookings-store";
import {
  sendBookingCancelledEmails,
  sendBookingCompletedEmails,
  sendBookingConfirmedEmails,
  sendOrderFulfillmentEmails,
} from "@/lib/mail";
import {
  ensureOrderAccessToken,
  getOrderByReference,
  isOrderPaid,
  updateOrderFulfillment,
} from "@/lib/orders-store";
import type { Product, ProductCategory } from "@/lib/product-types";
import {
  deleteProduct as removeProduct,
  readProducts,
  toggleProductActive as toggleProductVisibility,
  updateProductStock as persistProductStock,
  upsertProduct,
} from "@/lib/products-store";
import type { StudioService } from "@/lib/services";
import {
  deleteService as removeService,
  readServices,
  upsertService,
} from "@/lib/services-store";
import {
  readDeliverySettings,
  writeDeliverySettings,
} from "@/lib/delivery-store";
import type {
  DeliverySettings,
  FulfillmentStatus,
} from "@/lib/delivery-types";
import { fulfillmentStatuses } from "@/lib/delivery-types";
import { isStoreAdmin } from "@/lib/store-admin";
import {
  readTrainingSettings,
  writeTrainingSettings,
} from "@/lib/training-store";
import type { TrainingSettings } from "@/lib/training-types";
import { normalizeTrainingSettings } from "@/lib/training-types";

type ActionResult = { ok: true } | { ok: false; error: string };

async function requireAdmin(): Promise<{ ok: false; error: string } | null> {
  if (!(await isStoreAdmin())) return { ok: false, error: "Forbidden" };
  return null;
}

function revalidateAvailability() {
  revalidateStudioAvailability();
}

const categories: ProductCategory[] = [
  "lip-pigments",
  "brow-pigments",
  "aftercare",
  "kits",
];

export type ProductInput = {
  id?: string;
  name: string;
  slug?: string;
  category: ProductCategory;
  price: number;
  wasPrice?: number | null;
  volume: string;
  stock: number;
  isActive?: boolean;
  tagline: string;
  description: string;
  image: string;
  shade?: string;
  ingredients: string;
  usage: string;
  cautionsText: string;
  featured?: boolean;
  bestseller?: boolean;
};

export type ServiceInput = {
  id?: string;
  name: string;
  slug?: string;
  duration: string;
  fromPrice: number;
  wasPrice?: number | null;
  deposit?: number | null;
  summary: string;
  description: string;
  image: string;
  featured?: boolean;
};

function parseCautions(text: string) {
  return text
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

const MAX_MONEY_NAIRA = 100_000_000;
const MAX_STOCK = 1_000_000;
const VALID_BOOKING_STATUSES = new Set<BookingRequest["status"]>([
  "pending",
  "confirmed",
  "completed",
  "cancelled",
]);

function isSafeImageSrc(src: string): boolean {
  if (
    src.startsWith("/") &&
    !src.startsWith("//") &&
    !src.includes("..") &&
    !src.includes("\\") &&
    !/[\s\x00-\x1f\x7f]/.test(src)
  ) {
    return true;
  }
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com"
    );
  } catch {
    return false;
  }
}

export async function saveProduct(
  input: ProductInput,
): Promise<ActionResult & { product?: Product }> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const name = input.name?.trim() ?? "";
  if (name.length < 2) return { ok: false, error: "Enter a product name." };

  const category = input.category;
  if (!categories.includes(category)) {
    return { ok: false, error: "Choose a valid category." };
  }

  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 100 || price > MAX_MONEY_NAIRA) {
    return { ok: false, error: "Price must be between ₦100 and ₦100,000,000." };
  }

  const wasRaw =
    input.wasPrice === null ||
    input.wasPrice === undefined ||
    String(input.wasPrice).trim() === ""
      ? null
      : Number(input.wasPrice);
  if (
    wasRaw !== null &&
    (!Number.isFinite(wasRaw) || wasRaw < 0 || wasRaw > MAX_MONEY_NAIRA)
  ) {
    return { ok: false, error: "Enter a valid slash price, or leave it blank." };
  }
  if (wasRaw !== null && wasRaw <= price) {
    return {
      ok: false,
      error: "Slash / was-price must be higher than the selling price.",
    };
  }
  const wasPrice = wasRaw !== null ? Math.round(wasRaw) : null;

  const stockRaw = Number(input.stock);
  if (!Number.isFinite(stockRaw) || stockRaw < 0 || stockRaw > MAX_STOCK) {
    return { ok: false, error: "Enter a valid stock count." };
  }
  const stock = Math.round(stockRaw);

  const slug = slugify(input.slug?.trim() || name);
  if (!slug) return { ok: false, error: "Enter a valid slug." };

  const image = input.image?.trim() ?? "";
  if (!image || !isSafeImageSrc(image)) {
    return { ok: false, error: "Upload a valid product image." };
  }
  const products = await readProducts();
  const id = input.id?.trim() || `prod_${Date.now().toString(36)}`;

  if (products.some((p) => p.slug === slug && p.id !== id)) {
    return { ok: false, error: "Another product already uses that slug." };
  }

  const existing = products.find((p) => p.id === id);
  const product: Product = {
    id,
    slug,
    name,
    category,
    price: Math.round(price),
    wasPrice: wasPrice ?? undefined,
    volume: input.volume?.trim() || "10ml",
    stock,
    isActive:
      typeof input.isActive === "boolean"
        ? input.isActive
        : (existing?.isActive !== false),
    tagline: input.tagline?.trim() || "",
    description: input.description?.trim() || "",
    image,
    images: existing?.images?.length ? existing.images : [image],
    shade: input.shade?.trim() || undefined,
    ingredients: input.ingredients?.trim() || "",
    usage: input.usage?.trim() || "",
    cautions: parseCautions(input.cautionsText || ""),
    featured: Boolean(input.featured),
    bestseller: Boolean(input.bestseller),
  };

  if (product.images[0] !== image) {
    product.images = [image, ...product.images.filter((src) => src !== image)];
  }

  await upsertProduct(product);
  revalidateCatalog();
  return { ok: true, product };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;
  if (!(await removeProduct(id))) {
    return { ok: false, error: "Product not found." };
  }
  revalidateCatalog();
  return { ok: true };
}

export async function toggleProductActive(
  id: string,
): Promise<(ActionResult & { isActive?: boolean })> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const result = await toggleProductVisibility(id);
  if (!result.ok) return result;
  revalidateCatalog();
  return { ok: true, isActive: result.isActive };
}

export async function updateProductStock(
  id: string,
  stock: number,
): Promise<(ActionResult & { stock?: number })> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = Number(stock);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_STOCK) {
    return { ok: false, error: "Enter a valid stock count." };
  }
  const result = await persistProductStock(id, Math.round(parsed));
  if (!result.ok) return result;
  revalidateCatalog();
  return { ok: true, stock: result.stock };
}

export async function saveService(
  input: ServiceInput,
): Promise<ActionResult & { service?: StudioService }> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const name = input.name?.trim() ?? "";
  if (name.length < 2) return { ok: false, error: "Enter a service name." };

  const fromPrice = Number(input.fromPrice);
  if (
    !Number.isFinite(fromPrice) ||
    fromPrice < 0 ||
    fromPrice > MAX_MONEY_NAIRA
  ) {
    return { ok: false, error: "Enter a valid from-price." };
  }

  const wasRaw =
    input.wasPrice === null ||
    input.wasPrice === undefined ||
    String(input.wasPrice).trim() === ""
      ? null
      : Number(input.wasPrice);
  if (
    wasRaw !== null &&
    (!Number.isFinite(wasRaw) || wasRaw < 0 || wasRaw > MAX_MONEY_NAIRA)
  ) {
    return { ok: false, error: "Enter a valid slash price, or leave it blank." };
  }
  if (wasRaw !== null && wasRaw <= fromPrice) {
    return {
      ok: false,
      error: "Slash / was-price must be higher than the from-price.",
    };
  }
  const wasPrice = wasRaw !== null ? Math.round(wasRaw) : null;

  const depositRaw =
    input.deposit === null ||
    input.deposit === undefined ||
    String(input.deposit).trim() === ""
      ? null
      : Number(input.deposit);
  if (
    depositRaw !== null &&
    (!Number.isFinite(depositRaw) ||
      depositRaw < 0 ||
      depositRaw > MAX_MONEY_NAIRA)
  ) {
    return { ok: false, error: "Enter a valid deposit, or leave it blank." };
  }
  const deposit =
    depositRaw !== null ? Math.round(depositRaw) : null;

  const slug = slugify(input.slug?.trim() || name);
  if (!slug) return { ok: false, error: "Enter a valid slug." };

  const services = await readServices();
  const id = input.id?.trim() || `svc_${Date.now().toString(36)}`;

  if (services.some((s) => s.slug === slug && s.id !== id)) {
    return { ok: false, error: "Another service already uses that slug." };
  }

  const image = input.image?.trim() ?? "";
  if (!image || !isSafeImageSrc(image)) {
    return { ok: false, error: "Upload a valid service image." };
  }

  const service: StudioService = {
    id,
    slug,
    name,
    duration: input.duration?.trim() || "1 hr",
    fromPrice: Math.round(fromPrice),
    wasPrice: wasPrice ?? undefined,
    deposit: deposit ?? undefined,
    summary: input.summary?.trim() || "",
    description: input.description?.trim() || "",
    image,
    featured: Boolean(input.featured),
  };

  await upsertService(service);
  revalidateCatalog();
  return { ok: true, service };
}

export async function deleteService(id: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;
  if (!(await removeService(id))) {
    return { ok: false, error: "Service not found." };
  }
  revalidateCatalog();
  return { ok: true };
}

export async function setBookingStatus(
  id: string,
  status: BookingRequest["status"],
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!VALID_BOOKING_STATUSES.has(status)) {
    return { ok: false, error: "Invalid booking status." };
  }

  const previous = await getBookingById(id);
  if (!previous || !isBookingPaid(previous)) {
    return {
      ok: false,
      error: "Only deposit-paid bookings can be managed in admin.",
    };
  }

  const updated = await updateBookingStatus(id, status);
  if (!updated) return { ok: false, error: "Booking not found" };

  if (previous.status !== updated.status) {
    try {
      if (updated.status === "cancelled") {
        await sendBookingCancelledEmails(updated);
      } else if (updated.status === "confirmed") {
        await sendBookingConfirmedEmails(updated);
      } else if (updated.status === "completed") {
        await sendBookingCompletedEmails(updated);
      }
    } catch (err) {
      console.error("[mail] booking status notify failed:", err);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/account/bookings");
  revalidatePath(`/account/bookings/${encodeURIComponent(id)}`);
  return { ok: true };
}

export async function setOrderFulfillment(
  reference: string,
  fulfillmentStatus: FulfillmentStatus,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!fulfillmentStatuses.some((s) => s.value === fulfillmentStatus)) {
    return { ok: false, error: "Choose a valid order status." };
  }

  const previous = await getOrderByReference(reference);
  if (!previous || !isOrderPaid(previous)) {
    return { ok: false, error: "Only paid orders can be fulfilled." };
  }

  const updated = await updateOrderFulfillment(reference, fulfillmentStatus);
  if (!updated) return { ok: false, error: "Order not found." };

  const accessToken = await ensureOrderAccessToken(updated);
  const orderWithToken = { ...updated, accessToken };

  if (previous.fulfillmentStatus !== updated.fulfillmentStatus) {
    try {
      await sendOrderFulfillmentEmails(orderWithToken, fulfillmentStatus);
    } catch (err) {
      console.error("[mail] order fulfillment notify failed:", err);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${encodeURIComponent(reference)}`);
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${encodeURIComponent(reference)}`);
  revalidatePath(`/orders/${encodeURIComponent(accessToken)}`);
  return { ok: true };
}

export async function saveDeliverySettingsAction(
  settings: DeliverySettings,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (
    !Array.isArray(settings.abujaAreas) ||
    settings.abujaAreas.length === 0 ||
    settings.abujaAreas.length > 200
  ) {
    return { ok: false, error: "Add between 1 and 200 Abuja delivery areas." };
  }

  for (const area of settings.abujaAreas) {
    const price = Number(area?.price);
    if (!Number.isFinite(price) || price < 0 || price > MAX_MONEY_NAIRA) {
      return { ok: false, error: "Enter valid Abuja delivery prices." };
    }
  }
  if (
    !Number.isFinite(Number(settings.outOfAbujaPrice)) ||
    Number(settings.outOfAbujaPrice) < 0 ||
    Number(settings.outOfAbujaPrice) > MAX_MONEY_NAIRA ||
    !Number.isFinite(Number(settings.internationalPrice)) ||
    Number(settings.internationalPrice) < 0 ||
    Number(settings.internationalPrice) > MAX_MONEY_NAIRA
  ) {
    return { ok: false, error: "Enter valid shipping prices." };
  }

  await writeDeliverySettings(settings);
  revalidateStudioDelivery();
  return { ok: true };
}

export async function getDeliverySettingsAction() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return { ok: true as const, settings: await readDeliverySettings() };
}

export async function saveTrainingSettingsAction(
  settings: TrainingSettings,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const next = normalizeTrainingSettings(settings);
  if (next.mode === "cohorts" && next.cohorts.length === 0) {
    return {
      ok: false,
      error: "Add at least one cohort, or switch to “Will be announced”.",
    };
  }

  await writeTrainingSettings(next);
  revalidateStudioTraining();
  return { ok: true };
}

export async function getTrainingSettingsAction() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return { ok: true as const, settings: await readTrainingSettings() };
}

export async function getAdminImageUploadSignature(): Promise<CloudinaryUploadSignature> {
  const denied = await requireAdmin();
  if (denied) return denied;
  return createCloudinaryUploadSignature("yasbeauty");
}

export async function uploadAdminImage(formData: FormData) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return { error: "Choose an image to upload." };
    }
    return await uploadImage(file, "yasbeauty");
  } catch (err) {
    console.error("[admin] uploadAdminImage failed:", err);
    return { error: "Couldn't upload that image. Try again." };
  }
}

export async function blockDate(
  date: string,
  reason = "",
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const iso = date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return { ok: false, error: "Choose a valid date." };
  }

  const rows = await readBlockedDates();
  if (rows.some((row) => row.date === iso)) {
    return { ok: false, error: "That date is already blocked." };
  }

  rows.push({
    id: `bd_${Date.now().toString(36)}`,
    date: iso,
    reason: reason.trim().slice(0, 300),
  });
  await writeBlockedDates(rows);
  revalidateAvailability();
  return { ok: true };
}

export async function unblockDate(id: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const rows = await readBlockedDates();
  const next = rows.filter((row) => row.id !== id);
  if (next.length === rows.length) {
    return { ok: false, error: "Blocked date not found." };
  }
  await writeBlockedDates(next);
  revalidateAvailability();
  return { ok: true };
}

export async function saveWeeklyAvailability(
  openWeekdays: boolean[],
  slots: TimeSlot[],
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!Array.isArray(openWeekdays) || openWeekdays.length !== 7) {
    return { ok: false, error: "Weekly schedule must cover all 7 days." };
  }

  const cleanedSlots = (Array.isArray(slots) ? slots : [])
    .slice(0, 48)
    .map((slot) => ({
      id: String(slot?.id ?? "").trim().slice(0, 40),
      label: String(slot?.label ?? "").trim().slice(0, 60),
    }))
    .filter((slot) => slot.id && slot.label);

  if (cleanedSlots.length === 0) {
    return { ok: false, error: "Add at least one time slot." };
  }

  const config: AvailabilityConfig = {
    openWeekdays: openWeekdays.map(Boolean),
    slots: cleanedSlots,
  };
  await writeAvailability(config);
  revalidateAvailability();
  return { ok: true };
}

export async function getAvailabilitySnapshot() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const [availability, blocked] = await Promise.all([
    readAvailability(),
    readBlockedDates(),
  ]);
  return { ok: true as const, availability, blocked };
}
