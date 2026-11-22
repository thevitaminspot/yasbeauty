"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountIcon } from "@/components/account-icon";
import { AccountMenuClerk } from "@/components/account-menu-clerk";
import { isAuthEnabled } from "@/lib/auth-config";

function AccountSignInLink({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/sign-in"
      className={`inline-flex h-[2.65rem] items-center gap-2 px-2.5 text-[11px] font-medium uppercase tracking-[0.18em] transition hover:opacity-60 sm:h-[2.75rem] ${
        inverse ? "text-white" : "text-black"
      }`}
      aria-label="Sign in"
    >
      <AccountIcon className="size-[1.2rem] shrink-0" />
      <span className="hidden sm:inline">Sign in</span>
    </Link>
  );
}

/**
 * Always paint the Sign in control on the server + first client paint, then
 * swap to the Clerk-aware menu. Avoids hydration clashes with header icons.
 */
export function AccountMenu({ inverse = false }: { inverse?: boolean }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isAuthEnabled() || !mounted) {
    return <AccountSignInLink inverse={inverse} />;
  }

  return <AccountMenuClerk inverse={inverse} />;
}
