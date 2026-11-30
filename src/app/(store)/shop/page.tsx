import { Suspense } from "react";
import { ShopContent } from "@/app/(store)/shop/shop-content";
import { PageHeader } from "@/components/page-header";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Shop",
  description:
    "Nano pigments, brow & lash kits, and aftercare from Yas Beauty Allure — photographed from the stock we sell.",
  alternates: { canonical: "/shop" },
};

type Props = {
  searchParams: Promise<{ category?: string }>;
};

async function ShopGrid({ searchParams }: Props) {
  const { category } = await searchParams;
  return <ShopContent category={category} />;
}

export default function ShopPage(props: Props) {
  return (
    <div className={ui.pageShell}>
      <PageHeader
        eyebrow="Catalog"
        title="Pigments, kits"
        titleMuted="& care."
        lede="Nano pigments, brow & lash kits, and post-procedure aftercare — photographed directly from our stock."
      />

      <Suspense
        fallback={
          <div className="mt-10 space-y-8" aria-hidden>
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
              <div className="flex gap-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-10 w-28 animate-pulse rounded-full bg-paper-2"
                  />
                ))}
              </div>
              <div className="flex gap-2.5">
                <div className="h-10 w-52 animate-pulse rounded-full bg-paper-2" />
                <div className="h-10 w-36 animate-pulse rounded-full bg-paper-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/5] animate-pulse rounded-2xl bg-paper-2" />
                  <div className="h-3 w-16 animate-pulse rounded-full bg-paper-2" />
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-paper-2" />
                  <div className="h-4 w-24 animate-pulse rounded-full bg-paper-2" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <ShopGrid searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
