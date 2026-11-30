"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AccountMenuClerk } from "@/components/account-menu-clerk";
import { isAuthEnabled } from "@/lib/auth-config";

const emptySubscribe = () => () => {};

function AccountSignInLink({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/sign-in"
      className={`inline-flex h-10 items-center justify-center rounded-full border px-4 text-xs font-medium tracking-[-0.01em] transition-all duration-200 ${
        inverse
          ? "border-white/30 text-white hover:border-white hover:bg-white hover:text-ink"
          : "border-neutral-300 bg-white text-ink hover:border-ink hover:bg-ink hover:text-paper"
      }`}
      aria-label="Sign in"
    >
      Sign in
    </Link>
  );
}

/**
 * Always paint the Sign in pill on server + first paint, then swap to Clerk.
 */
export function AccountMenu({ inverse = false }: { inverse?: boolean }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isAuthEnabled() || !mounted) {
    return <AccountSignInLink inverse={inverse} />;
  }

  return <AccountMenuClerk inverse={inverse} />;
}
