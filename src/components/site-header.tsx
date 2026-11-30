"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import { Logo } from "@/components/logo";
import { SiteSearch } from "@/components/site-search";
import { useCart } from "@/context/cart-context";
import { ui } from "@/lib/ui";

const NAV_LINKS = [
  {
    href: "/shop",
    label: "Shop",
    matches: (p: string) =>
      p.startsWith("/shop") ||
      p.startsWith("/collections") ||
      p.startsWith("/products"),
  },
  {
    href: "/services",
    label: "Services",
    matches: (p: string) => p.startsWith("/services"),
  },
  {
    href: "/book",
    label: "Book",
    matches: (p: string) => p.startsWith("/book"),
  },
  {
    href: "/contact",
    label: "Contact",
    matches: (p: string) => p.startsWith("/contact"),
  },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { itemCount, ready: cartReady } = useCart();
  const bagCount = cartReady ? itemCount : 0;
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileOpen = openPath === pathname;
  const menuId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenPath(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 text-ink backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[1340px] items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 lg:px-10">
        {/* Left: Brand mark */}
        <Logo className="shrink-0" variant="default" />

        {/* Center: 4 direct single-click links */}
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => {
            const active = link.matches(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[13px] tracking-[-0.005em] transition-colors ${
                  active
                    ? "font-semibold text-ink"
                    : "font-medium text-neutral-500 hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Quiet search + Bag + Hairline Divider + Sign In Pill */}
        <div className="nav-actions shrink-0">
          <SiteSearch
            tone="light"
            className="mr-1 hidden w-44 lg:block xl:w-52"
          />

          <Link
            href="/search"
            className="nav-icon text-ink transition hover:bg-paper-2 lg:hidden"
            aria-label="Search"
          >
            <SearchIcon />
          </Link>

          <Link
            href="/cart"
            className="nav-icon relative text-ink transition hover:bg-paper-2"
            aria-label={bagCount > 0 ? `Bag, ${bagCount} items` : "Bag"}
          >
            <BagIcon />
            {bagCount > 0 ? (
              <span className="nav-bag-badge">
                {bagCount > 99 ? "99+" : bagCount}
              </span>
            ) : null}
          </Link>

          <span
            className="mx-1.5 hidden h-5 w-px bg-line sm:inline-block"
            aria-hidden
          />

          <div className="hidden sm:block">
            <AccountMenu />
          </div>

          <button
            type="button"
            className="nav-menu-toggle ml-1 text-ink transition hover:bg-paper-2 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls={menuId}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() =>
              setOpenPath((curr) => (curr === pathname ? null : pathname))
            }
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer — Crisp Uncluttered White */}
      {mobileOpen ? (
        <div
          id={menuId}
          className="nav-mobile-drawer fixed inset-0 z-[60] flex flex-col bg-white text-ink lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between gap-3 border-b border-line px-4 sm:px-6">
            <Logo variant="default" />
            <button
              ref={closeRef}
              type="button"
              className="nav-icon text-ink transition hover:bg-paper-2"
              aria-label="Close menu"
              onClick={() => setOpenPath(null)}
            >
              <CloseIcon />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-6 sm:px-8">
            <SiteSearch
              tone="light"
              compact
              onNavigate={() => setOpenPath(null)}
            />

            <nav className="mt-8" aria-label="Mobile">
              <ul className="flex flex-col divide-y divide-line">
                {NAV_LINKS.map((link) => {
                  const active = link.matches(pathname);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setOpenPath(null)}
                        className={`flex items-center justify-between py-4 text-2xl font-semibold tracking-tight transition ${
                          active ? "text-ink" : "text-neutral-500 hover:text-ink"
                        }`}
                      >
                        <span>{link.label}</span>
                        <span className="text-base text-neutral-400">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-line pt-6">
                <Link
                  href="/sign-in"
                  onClick={() => setOpenPath(null)}
                  className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-medium text-ink"
                >
                  Sign in
                </Link>
                <Link
                  href="/account/orders"
                  onClick={() => setOpenPath(null)}
                  className="rounded-full border border-line px-4 py-2 text-xs font-medium text-neutral-600"
                >
                  Orders
                </Link>
                <Link
                  href="/account/bookings"
                  onClick={() => setOpenPath(null)}
                  className="rounded-full border border-line px-4 py-2 text-xs font-medium text-neutral-600"
                >
                  Bookings
                </Link>
              </div>
            </nav>
          </div>

          <div className="shrink-0 border-t border-line bg-white px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
            <Link
              href="/book"
              onClick={() => setOpenPath(null)}
              className={`${ui.btnPrimary} group w-full`}
            >
              <span>Book studio</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16.5 16.5 20 20" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path d="M4 7.5h16M4 12h16M4 16.5h16" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path
        d="M6.5 8.5h11l-.7 10.2a1.5 1.5 0 0 1-1.5 1.4H8.7a1.5 1.5 0 0 1-1.5-1.4L6.5 8.5Z"
        strokeLinejoin="round"
      />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" strokeLinecap="round" />
    </svg>
  );
}
