"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AdminMobileBar,
  AdminSidebar,
  currentAdminPage,
  useAdminMobileNav,
} from "@/components/admin/sidebar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mobile = useAdminMobileNav();
  const page = currentAdminPage(pathname);
  const onHelp = pathname === "/admin/help";

  return (
    <div className="min-h-screen bg-paper-2 md:flex">
      <AdminSidebar
        mobileOpen={mobile.open}
        onMobileClose={mobile.closeMenu}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileBar
          onOpen={mobile.openMenu}
          groupLabel={page?.group}
          pageLabel={page?.label}
        />

        <div className="hidden items-center justify-between gap-4 border-b border-line bg-white/90 px-8 py-3.5 backdrop-blur-md md:flex lg:px-10">
          {page ? (
            <p className="text-xs text-muted">
              <span>{page.group}</span>
              <span className="mx-2 text-neutral-300">/</span>
              <span className="font-medium text-ink">{page.label}</span>
            </p>
          ) : (
            <span />
          )}
          {!onHelp ? (
            <Link
              href="/admin/help"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
            >
              Help
            </Link>
          ) : null}
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:px-8 md:py-10 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
