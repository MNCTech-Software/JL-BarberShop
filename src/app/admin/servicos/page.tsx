import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/layout/AdminShell";
import { CatalogAdminClient } from "@/components/admin/CatalogAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });

  return (
    <AdminShell adminName={session.name} shopName={settings?.shopName || "João Barbershop"}>
      <CatalogAdminClient />
    </AdminShell>
  );
}
