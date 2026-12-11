import Link from "next/link";
import { Suspense } from "react";
import { adminGhostBtn, adminPrimaryBtn } from "@/components/admin/form-styles";
import { MailboxManager } from "@/components/mail/mailbox-manager";
import { DynamicMarker } from "@/components/ui/dynamic-marker";
import { requireMailManagePage } from "@/lib/mail-access";
import { getMailDomain } from "@/lib/mailboxes";

export const metadata = { title: "Mailboxes" };
export const instant = false;

export default function MailManagePage() {
  return (
    <>
      <DynamicMarker />
      <Suspense
        fallback={
          <div className="flex min-h-[100dvh] items-center justify-center bg-paper-2 text-sm text-muted">
            Loading mailboxes…
          </div>
        }
      >
        <AuthedMailManagePage />
      </Suspense>
    </>
  );
}

async function AuthedMailManagePage() {
  const user = await requireMailManagePage();
  const domain = getMailDomain();

  return (
    <main className="min-h-[100dvh] bg-paper-2 px-5 py-10 text-ink md:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-neutral-600">
              Webmail · Admin
            </p>
            <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              Mailboxes
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Create addresses on @{domain} and assign them to team members.
              Signed in as{" "}
              <span className="font-medium text-ink">{user.email}</span>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/mail" className={adminPrimaryBtn}>
              Open Webmail
            </Link>
            <Link href="/admin" className={adminGhostBtn}>
              Admin
            </Link>
          </div>
        </header>

        <MailboxManager initialDomain={domain} />
      </div>
    </main>
  );
}
