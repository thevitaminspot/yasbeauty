import { SystemHealthPanel } from "@/components/admin/system-health-panel";
import { AdminPageHeader, AdminPanel } from "@/components/admin/ui";
import { site } from "@/lib/site";
import { requireAdminPage } from "@/lib/store-admin";

export const metadata = { title: "System" };
export const instant = false;

export default async function AdminSystemPage() {
  await requireAdminPage();
  return (
    <div>
      <AdminPageHeader
        eyebrow="Setup"
        title="System"
        description="Confirm env, Neon, Clerk, Paystack, Resend, and Cloudinary — then run front + back smoke tests before going live."
      />

      <AdminPanel className="mb-6 p-6 sm:p-7">
        <h2 className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
          Checklist
        </h2>
        <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-neutral-600 marker:font-medium marker:text-muted">
          <li>
            Set Production env vars in Vercel (see{" "}
            <code className="rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">
              .env.example
            </code>
            ).
          </li>
          <li>
            Verify your sending domain in Resend, and keep{" "}
            <code className="rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">
              RESEND_FROM
            </code>{" "}
            on that domain.
          </li>
          <li>
            Keep{" "}
            <code className="rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-xs text-ink">
              STORE_ADMIN_EMAILS
            </code>{" "}
            as the operator logins that can open this admin (primary:{" "}
            <span className="font-medium text-ink">{site.email}</span>).
          </li>
          <li>
            Confirm Paystack keys for NGN checkout, then seed the starter
            catalogue if shop tables are empty.
          </li>
        </ol>
      </AdminPanel>

      <AdminPanel className="p-6 sm:p-7">
        <h2 className="font-sans text-xl font-semibold tracking-[-0.02em] text-ink">
          Front + back tests
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Frontend checks run in the browser. Backend checks hit Neon, shop
          tables, and required secrets.
        </p>
        <div className="mt-6">
          <SystemHealthPanel />
        </div>
      </AdminPanel>
    </div>
  );
}
