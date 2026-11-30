"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import { Logo } from "@/components/logo";
import { SiteSearch } from "@/components/site-search";
import { useCart } from "@/context/cart-context";
import { site, whatsappHref } from "@/lib/site";
import { ui } from "@/lib/ui";

const NAV_LINKS = [
  {
    href: "/shop",
    label: "Shop",
    hint: "Nano pigments, kits & aftercare",
    matches: (p: string) =>
      p.startsWith("/shop") ||
      p.startsWith("/collections") ||
      p.startsWith("/products"),
  },
  {
    href: "/services",
    label: "Services",
    hint: "Nano brows, lip blush & training",
    matches: (p: string) => p.startsWith("/services"),
  },
  {
    href: "/book",
    label: "Book",
    hint: "Reserve your Maitama chair",
    matches: (p: string) => p.startsWith("/book"),
  },
  {
    href: "/contact",
    label: "Contact",
    hint: "Quito 8, Maitama · WhatsApp",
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
  const drawerRef = useRef<HTMLDivElement>(null);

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
    drawerRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`sticky top-0 border-b border-line text-ink transition-colors duration-200 ${
          mobileOpen
            ? "z-[60] bg-white"
            : "z-50 bg-white/95 backdrop-blur-md"
        }`}
      >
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
              onClick={() => setOpenPath(null)}
              className="nav-icon text-ink transition hover:bg-paper-2 lg:hidden"
              aria-label="Search"
            >
              <SearchIcon />
            </Link>

            <Link
              href="/cart"
              onClick={() => setOpenPath(null)}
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
      </header>

      {/* Mobile Dropdown Sheet — Rendered outside <header> so backdrop-blur never traps position:fixed */}
      {mobileOpen ? (
        <div
          className="nav-mobile-drawer fixed inset-x-0 bottom-0 top-[var(--header-h)] z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Dimmed backdrop — tap outside to close */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpenPath(null)}
            className="animate-backdrop-in absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
          />

          {/* Crisp drop-down sheet anchored directly under header */}
          <div
            id={menuId}
            ref={drawerRef}
            tabIndex={-1}
            className="nav-mobile-sheet relative max-h-full overflow-y-auto overscroll-contain rounded-b-3xl border-b border-line bg-white shadow-2xl shadow-black/15 outline-none"
          >
            <div className="px-5 pb-6 pt-3 sm:px-7">
              <nav aria-label="Mobile">
                <ul className="divide-y divide-line">
                  {NAV_LINKS.map((link) => {
                    const active = link.matches(pathname);
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpenPath(null)}
                          className="group flex items-center justify-between gap-4 py-3.5 transition"
                        >
                          <div className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span
                                className={`font-sans text-lg tracking-[-0.02em] ${
                                  active
                                    ? "font-semibold text-ink"
                                    : "font-medium text-neutral-700 group-hover:text-ink"
                                }`}
                              >
                                {link.label}
                              </span>
                              {active ? (
                                <span
                                  className="size-1.5 rounded-full bg-ink"
                                  aria-hidden
                                />
                              ) : null}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {link.hint}
                            </span>
                          </div>
                          <span
                            className="shrink-0 text-sm text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink"
                            aria-hidden
                          >
                            →
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Account & quick shortcuts */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/account/bookings"
                    onClick={() => setOpenPath(null)}
                    className="inline-flex h-10 items-center rounded-full border border-line bg-paper-2 px-4 text-xs font-medium text-ink transition hover:border-ink"
                  >
                    My bookings
                  </Link>
                  <Link
                    href="/account/orders"
                    onClick={() => setOpenPath(null)}
                    className="inline-flex h-10 items-center rounded-full border border-line bg-paper-2 px-4 text-xs font-medium text-ink transition hover:border-ink"
                  >
                    My orders
                  </Link>
                </div>
                <div className="sm:hidden">
                  <AccountMenu />
                </div>
              </div>

              {/* Primary booking CTA */}
              <div className="mt-5">
                <Link
                  href="/book"
                  onClick={() => setOpenPath(null)}
                  className={`${ui.btnPrimary} group w-full`}
                >
                  <span>Book an appointment</span>
                  <span className={ui.ctaArrowCircle} aria-hidden>
                    →
                  </span>
                </Link>
              </div>

              {/* Quiet studio footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pb-[env(safe-area-inset-bottom)] text-xs text-muted">
                <a
                  href={site.address.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-ink"
                >
                  {site.address.label} ↗
                </a>
                <a
                  href={whatsappHref("Hi Yas Beauty Allure.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-ink transition hover:opacity-70"
                >
                  WhatsApp ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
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
