import { cache } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth-config";

export function isDevAdminBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.ALLOW_DEV_ADMIN_BYPASS !== "false"
  );
}

export const isStoreAdmin = cache(async (): Promise<boolean> => {
  if (!isAuthEnabled()) {
    return isDevAdminBypassEnabled();
  }

  const { auth, currentUser } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (!userId) return false;

  const user = await currentUser();
  if (!user) return false;

  if (user.publicMetadata?.role === "admin") return true;

  const allowlist =
    process.env.STORE_ADMIN_EMAILS?.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean) ?? [];

  if (allowlist.length === 0) return false;

  const primary = user.primaryEmailAddress;
  if (!primary || primary.verification?.status !== "verified") {
    return false;
  }

  return allowlist.includes(primary.emailAddress.trim().toLowerCase());
});

/**
 * Per-page authorization guard for `/admin/**` Server Components.
 * Layouts do not prevent parallel child RSC segment execution or re-run on soft
 * navigations, so every admin page calls this before querying PII.
 */
export async function requireAdminPage(): Promise<void> {
  if (await isStoreAdmin()) return;

  if (!isAuthEnabled()) {
    redirect("/");
  }

  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in?redirect_url=/admin");
  }

  redirect("/");
}
