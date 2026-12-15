import {
  ProductsManager,
  type ProductFilterTab,
} from "@/components/admin/products-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { readProducts } from "@/lib/products-store";
import { requireAdminPage } from "@/lib/store-admin";

export const metadata = { title: "Products" };
export const instant = false;

const VALID_TABS = new Set<ProductFilterTab>([
  "all",
  "active",
  "hidden",
  "low_stock",
]);

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await requireAdminPage();
  const [products, query] = await Promise.all([readProducts(), searchParams]);
  const rawTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const initialTab: ProductFilterTab =
    rawTab && VALID_TABS.has(rawTab as ProductFilterTab)
      ? (rawTab as ProductFilterTab)
      : "all";

  return (
    <div>
      <AdminPageHeader
        eyebrow="Shop"
        title="Products"
        description="Add, edit, hide, or adjust live stock. Stock updates automatically when orders are paid."
      />
      <ProductsManager products={products} initialTab={initialTab} />
    </div>
  );
}
