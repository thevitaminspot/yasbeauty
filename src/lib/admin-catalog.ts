import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateCatalog() {
  revalidateTag("catalog-products", { expire: 0 });
  revalidateTag("catalog-services", { expire: 0 });
  revalidateTag("catalog-prices", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/services");
  revalidatePath("/shop");
  revalidatePath("/services");
  revalidatePath("/book");
  revalidatePath("/sitemap.xml");
}

export function revalidateStudioAvailability() {
  revalidateTag("studio-availability", { expire: 0 });
  revalidatePath("/admin");
  revalidatePath("/admin/availability");
  revalidatePath("/book");
}

export function revalidateStudioDelivery() {
  revalidateTag("studio-delivery", { expire: 0 });
  revalidatePath("/admin/delivery");
  revalidatePath("/checkout");
}

export function revalidateStudioTraining() {
  revalidateTag("studio-training", { expire: 0 });
  revalidatePath("/admin/training");
  revalidatePath("/book");
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
