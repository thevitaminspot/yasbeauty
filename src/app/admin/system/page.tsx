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

      <AdminPanel className="mb-8 p-5">
        <h2 className="font-serif text-2xl italic text-black">Checklist</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-neutral-600">
          <li>
            Set Production env vars in Vercel (see{" "}
            <code className="text-xs text-black">.env.example</code>).
          </li>
          <li>
            Verify your sending domain in Resend, and keep{" "}
            <code className="text-xs text-black">RESEND_FROM</code> on that
            domain.
          </li>
          <li>
            Keep <code className="text-xs text-black">STORE_ADMIN_EMAILS</code>{" "}
            as the operator logins that can open this admin (primary:{" "}
            {site.email}).
          </li>
          <li>
            Confirm Paystack keys for NGN checkout, then seed the starter
            catalogue if shop tables are empty.
          </li>
        </ol>
      </AdminPanel>

      <AdminPanel className="p-5">
        <h2 className="font-serif text-2xl italic text-black">
          Front + back tests
        </h2>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          Frontend checks run in the browser. Backend checks hit Neon, shop
          tables, and required secrets.
        </p>
        <div className="mt-5">
          <SystemHealthPanel />
        </div>
      </AdminPanel>
    </div>
  );
}
