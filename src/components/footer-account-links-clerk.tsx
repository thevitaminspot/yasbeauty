"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";

export function FooterAccountLinksClerk() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded || !isSignedIn) {
    return (
      <li>
        <Link
          href="/sign-in"
          className="text-sm text-neutral-300 transition hover:text-white"
        >
          Sign in
        </Link>
      </li>
    );
  }

  return (
    <>
      <li>
        <Link
          href="/account/orders"
          className="text-sm text-neutral-300 transition hover:text-white"
        >
          My orders
        </Link>
      </li>
      <li>
        <Link
          href="/account/bookings"
          className="text-sm text-neutral-300 transition hover:text-white"
        >
          My bookings
        </Link>
      </li>
    </>
  );
}
