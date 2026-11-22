import Link from "next/link";

/** Shown when a user is not authorized or admin authentication is disabled. */
export function AdminUnauthorized({
  email,
  authDisabled = false,
}: {
  email?: string | null;
  authDisabled?: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-5">
      <div className="w-full max-w-md border border-neutral-200 bg-white p-8 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          Admin
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-black">
          Access restricted
        </h1>
        <p className="mt-3 text-sm leading-6 text-neutral-600">
          {authDisabled ? (
            <>
              Admin authentication is not enabled for this environment. Contact
              the store administrator to configure authentication.
            </>
          ) : email ? (
            <>
              Signed in as <strong className="text-black">{email}</strong>,
              which does not have admin access.
            </>
          ) : (
            <>This account does not have admin access.</>
          )}
        </p>
        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {!authDisabled ? (
            <Link
              href="/sign-in?redirect_url=/admin"
              className="border border-black bg-black px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] text-white"
            >
              Switch account
            </Link>
          ) : null}
          <Link
            href="/"
            className="border border-neutral-300 bg-white px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] text-neutral-700"
          >
            Back to site
          </Link>
        </div>
      </div>
    </main>
  );
}
