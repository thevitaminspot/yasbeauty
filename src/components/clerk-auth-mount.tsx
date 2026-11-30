"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const emptySubscribe = () => () => {};

/**
 * Clerk <SignIn>/<SignUp> inject a host node on the client that does not match
 * SSR markup (ClerkHostRenderer). Mount only after hydration to avoid mismatch.
 */
export function ClerkAuthMount({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) return fallback;

  return children;
}
