import { Suspense } from "react";
import { CatalogPriceSync } from "@/components/catalog-price-sync";
import { CookieConsentProvider } from "@/components/cookie-consent";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CartProvider } from "@/context/cart-context";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <CookieConsentProvider>
        <CatalogPriceSync />
        <Suspense
          fallback={
            <header className="sticky top-0 z-50 border-b border-line bg-white/95 px-4 py-4 backdrop-blur-md lg:px-10">
              <div className="mx-auto h-10 max-w-[1340px] rounded-full bg-paper-2" />
            </header>
          }
        >
          <SiteHeader />
        </Suspense>
        <main className="min-w-0 flex-1 bg-paper">{children}</main>
        <SiteFooter />
      </CookieConsentProvider>
    </CartProvider>
  );
}
