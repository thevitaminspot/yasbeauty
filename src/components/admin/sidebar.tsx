"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type SVGProps,
} from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconDashboard(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function IconBag(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M6.5 8.5h11l-.7 10.2a1.5 1.5 0 0 1-1.5 1.4H8.7a1.5 1.5 0 0 1-1.5-1.4L6.5 8.5Z" strokeLinejoin="round" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPackage(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z" strokeLinejoin="round" />
      <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
    </svg>
  );
}

function IconSpark(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  );
}

function IconCalendar(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3.5v3M16 3.5v3M3.5 10h17" strokeLinecap="round" />
    </svg>
  );
}

function IconClock(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" />
    </svg>
  );
}

function IconCohort(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M4 19.5V8.2L12 4l8 4.2v11.3" strokeLinejoin="round" />
      <path d="M12 12v7.5M8 15.5h8" strokeLinecap="round" />
    </svg>
  );
}

function IconMail(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function IconInbox(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" strokeLinejoin="round" />
      <path d="M3.5 13h5l1.5 2.5h4l1.5-2.5h5v5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-5Z" strokeLinejoin="round" />
    </svg>
  );
}

function IconPeople(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 18.5c.8-2.6 2.8-4 5.5-4s4.7 1.4 5.5 4" strokeLinecap="round" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M14.5 18.5c.5-1.8 1.7-2.9 3.5-2.9 1.2 0 2.2.5 2.9 1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconSettings(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path
        d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconTruck(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M3 7.5h11v8H3z" strokeLinejoin="round" />
      <path d="M14 10.5h4.2L21 13.2v2.3h-7v-5Z" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17" cy="17.5" r="1.6" />
    </svg>
  );
}

function IconHelp(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.8 9.4a2.4 2.4 0 0 1 4.5.9c0 1.4-1.4 2-2.3 2.5" strokeLinecap="round" />
      <path d="M12 16.4h.01" strokeLinecap="round" />
    </svg>
  );
}

function IconMenu(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M4 7.5h16M4 12h16M4 16.5h16" strokeLinecap="round" />
    </svg>
  );
}

function IconClose(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function IconChevron(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
      <path d="m8 10 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type NavLink = {
  href: string;
  label: string;
  exact?: boolean;
  icon: ComponentType<{ className?: string }>;
  group: string;
};

const primaryLinks: NavLink[] = [
  { href: "/admin", label: "Today", exact: true, icon: IconDashboard, group: "Overview" },
  { href: "/admin/orders", label: "Orders", icon: IconBag, group: "Shop" },
  { href: "/admin/bookings", label: "Bookings", icon: IconCalendar, group: "Studio" },
  { href: "/admin/customers", label: "Customers", icon: IconPeople, group: "Shop" },
  { href: "/admin/products", label: "Products", icon: IconPackage, group: "Shop" },
  { href: "/admin/messages", label: "Messages", icon: IconMail, group: "Inbox" },
  { href: "/mail", label: "Webmail", icon: IconInbox, group: "Inbox" },
];

const settingsLinks: NavLink[] = [
  { href: "/admin/services", label: "Services", icon: IconSpark, group: "Settings" },
  { href: "/admin/training", label: "Training", icon: IconCohort, group: "Settings" },
  { href: "/admin/availability", label: "Hours", icon: IconClock, group: "Settings" },
  { href: "/admin/delivery", label: "Delivery", icon: IconTruck, group: "Settings" },
  { href: "/admin/system", label: "System", icon: IconSettings, group: "Settings" },
];

export const adminNavLinks = [...primaryLinks, ...settingsLinks];

const SETTINGS_OPEN_KEY = "yas-admin-settings-open";

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function settingsRouteActive(pathname: string) {
  return settingsLinks.some((link) => isActive(pathname, link.href, link.exact));
}

function NavItem({
  link,
  pathname,
  onNavigate,
}: {
  link: NavLink;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = isActive(pathname, link.href, link.exact);
  const Icon = link.icon;
  return (
    <li>
      <Link
        href={link.href}
        onClick={onNavigate}
        className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition ${
          active
            ? "bg-white font-medium text-ink"
            : "text-neutral-400 hover:bg-white/8 hover:text-white"
        }`}
      >
        <Icon
          className={`size-4 shrink-0 ${
            active
              ? "text-ink"
              : "text-neutral-500 group-hover:text-neutral-300"
          }`}
        />
        <span>{link.label}</span>
      </Link>
    </li>
  );
}

const settingsListeners = new Set<() => void>();

function subscribeSettingsOpen(onChange: () => void) {
  settingsListeners.add(onChange);
  return () => {
    settingsListeners.delete(onChange);
  };
}

function getSettingsOpenSnapshot(): boolean | null {
  try {
    const stored = window.localStorage.getItem(SETTINGS_OPEN_KEY);
    if (stored === "1") return true;
    if (stored === "0") return false;
  } catch {
    /* ignore */
  }
  return null;
}

function getSettingsOpenServer(): boolean | null {
  return null;
}

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const onSettings = settingsRouteActive(pathname);
  const storedOpen = useSyncExternalStore(
    subscribeSettingsOpen,
    getSettingsOpenSnapshot,
    getSettingsOpenServer,
  );
  const settingsOpen = onSettings || storedOpen === true;

  function toggleSettings() {
    const next = !settingsOpen;
    try {
      window.localStorage.setItem(SETTINGS_OPEN_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    for (const listener of settingsListeners) listener();
  }

  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3.5 py-2">
      <ul className="space-y-1">
        {primaryLinks.map((link) => (
          <NavItem
            key={link.href}
            link={link}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </ul>

      <div className="border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={toggleSettings}
          aria-expanded={settingsOpen}
          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500 transition hover:text-neutral-300"
        >
          Settings
          <IconChevron
            className={`size-3.5 transition ${settingsOpen ? "rotate-0" : "-rotate-90"}`}
            aria-hidden
          />
        </button>
        {settingsOpen ? (
          <ul className="mt-1 space-y-1">
            {settingsLinks.map((link) => (
              <NavItem
                key={link.href}
                link={link}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        ) : null}
      </div>
    </nav>
  );
}

function SidebarFooter({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const helpActive = isActive(pathname, "/admin/help");
  return (
    <div className="mt-auto shrink-0 space-y-2 border-t border-white/10 px-4 py-4">
      <Link
        href="/admin/help"
        onClick={onNavigate}
        className={`flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium transition ${
          helpActive
            ? "bg-white text-ink"
            : "border border-white/15 text-neutral-300 hover:border-white hover:text-white"
        }`}
      >
        <IconHelp className="size-4 shrink-0" aria-hidden />
        Help &amp; guide
      </Link>
      <Link
        href="/shop"
        onClick={onNavigate}
        className="flex items-center justify-between rounded-full border border-white/15 px-4 py-2.5 text-xs font-medium text-neutral-300 transition hover:border-white hover:text-white"
      >
        <span>View storefront</span>
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

function SidebarBrand() {
  return (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-6">
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white">
        <Image
          src="/brand/yba-logo.png"
          alt=""
          width={40}
          height={40}
          className="size-full object-cover"
          quality={100}
        />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-white">
          Yas Beauty
        </span>
        <span className="mt-0.5 block font-serif text-xs italic text-neutral-400">
          Studio Admin
        </span>
      </span>
    </Link>
  );
}

export function AdminSidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      <aside className="relative hidden md:sticky md:top-0 md:flex md:h-screen md:w-[16.5rem] md:shrink-0 md:flex-col md:border-r md:border-white/10 md:bg-ink">
        <div className="relative flex h-full min-h-0 flex-1 flex-col">
          <div className="shrink-0">
            <SidebarBrand />
          </div>
          <SidebarNav pathname={pathname} />
          <SidebarFooter pathname={pathname} />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onMobileClose}
          />
          <aside className="relative flex h-full min-h-0 w-[min(100%,17.5rem)] flex-col bg-ink shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 pr-3">
              <SidebarBrand />
              <button
                type="button"
                aria-label="Close"
                onClick={onMobileClose}
                className="rounded-full p-2 text-neutral-400 transition hover:bg-white/10 hover:text-white"
              >
                <IconClose className="size-5" />
              </button>
            </div>
            <SidebarNav pathname={pathname} onNavigate={onMobileClose} />
            <SidebarFooter pathname={pathname} onNavigate={onMobileClose} />
          </aside>
        </div>
      ) : null}
    </>
  );
}

export function AdminMobileBar({
  onOpen,
  pageLabel,
  groupLabel,
}: {
  onOpen: () => void;
  pageLabel?: string;
  groupLabel?: string;
}) {
  return (
    <div className="sticky top-0 z-40 flex items-center gap-2 border-b border-line bg-white/95 px-4 py-3 backdrop-blur-md md:hidden">
      <button
        type="button"
        aria-label="Open admin menu"
        onClick={onOpen}
        className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink transition hover:border-ink"
      >
        <IconMenu className="size-4" aria-hidden />
        Menu
      </button>
      <div className="min-w-0 flex-1 truncate text-right text-xs text-muted">
        {pageLabel ? (
          <>
            {groupLabel ? `${groupLabel} · ` : null}
            <span className="font-medium text-ink">{pageLabel}</span>
          </>
        ) : null}
      </div>
      <Link
        href="/admin/help"
        className="shrink-0 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-neutral-700"
      >
        Help
      </Link>
    </div>
  );
}

export function useAdminMobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return {
    open,
    openMenu: () => setOpen(true),
    closeMenu: () => setOpen(false),
  };
}

const helpPage: NavLink = {
  href: "/admin/help",
  label: "Help",
  exact: true,
  icon: IconHelp,
  group: "Guide",
};

export function currentAdminPage(pathname: string) {
  if (isActive(pathname, helpPage.href, true)) return helpPage;
  const exact = adminNavLinks.find((link) => link.href === pathname);
  if (exact) return exact;
  return adminNavLinks.find(
    (link) => link.href !== "/admin" && pathname.startsWith(`${link.href}/`),
  );
}
