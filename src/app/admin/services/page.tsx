import { ServicesManager } from "@/components/admin/services-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { readServices } from "@/lib/services-store";
import { requireAdminPage } from "@/lib/store-admin";

export const metadata = { title: "Services" };
export const instant = false;

export default async function AdminServicesPage() {
  await requireAdminPage();
  const services = await readServices();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Studio"
        title="Services"
        description="Manage studio procedures and training."
      />
      <ServicesManager services={services} />
    </div>
  );
}
