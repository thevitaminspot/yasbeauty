import Link from "next/link";
import { adminGhostBtn, adminPrimaryBtn } from "@/components/admin/form-styles";

/** Shown when a user is not authorized or admin authentication is disabled. */
export function AdminUnauthorized({
  email,
  authDisabled = false,
}: {
  email?: string | null;
  authDisabled?: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-2 px-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
        <p className="inline-flex items-center rounded-full border border-line bg-paper-2 px-3 py-1 text-[11px] font-medium text-neutral-600">
          Admin
        </p>
        <h1 className="mt-4 font-sans text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
          Access restricted
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          {authDisabled ? (
            <>
              Admin authentication is not enabled for this environment. Contact
              the store administrator to configure authentication.
            </>
          ) : email ? (
            <>
              Signed in as <strong className="text-ink">{email}</strong>, which
              does not have admin access.
            </>
          ) : (
            <>This account does not have admin access.</>
          )}
        </p>
        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {!authDisabled ? (
            <Link
              href="/sign-in?redirect_url=/admin"
              className={adminPrimaryBtn}
            >
              Switch account
            </Link>
          ) : null}
          <Link href="/" className={adminGhostBtn}>
            Back to site
          </Link>
        </div>
      </div>
    </main>
  );
}
