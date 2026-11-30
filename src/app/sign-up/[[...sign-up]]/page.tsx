import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { isAuthEnabled } from "@/lib/auth-config";
import { ui } from "@/lib/ui";
import { SignUpPanel } from "./sign-up-panel";

export default function SignUpPage() {
  if (!isAuthEnabled()) {
    return (
      <div className={ui.pageShellNarrow}>
        <div className="mx-auto max-w-lg rounded-3xl bg-paper-2 p-8 text-center sm:p-12">
          <PageHeader
            eyebrow="Account"
            title="Create account"
            lede="Accounts aren't available at the moment. You can still browse the shop and book online."
            align="center"
          />
          <Link href="/" className={`${ui.btnPrimary} mt-8`}>
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper px-4 pt-12 pb-6 sm:pt-16">
      <div className="mx-auto max-w-md text-center">
        <p className={ui.eyebrow}>Yas Beauty Allure</p>
        <p className="mt-3 text-sm text-muted">
          Create your account to track deliveries and studio chair bookings.
        </p>
      </div>
      <div className="-mt-8">
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-16">
              <div className="h-80 w-full max-w-sm animate-pulse rounded-3xl border border-line bg-paper-2" />
            </div>
          }
        >
          <SignUpPanel />
        </Suspense>
      </div>
    </div>
  );
}
