import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { getShopNowParts } from "@/lib/format";
import { AdminShell } from "@/components/layout/AdminShell";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
  const { dateStr } = getShopNowParts();

  return (
    <AdminShell adminName={session.name} shopName={settings?.shopName || "João Barbershop"}>
      <AdminDashboardClient initialDate={dateStr} />
    </AdminShell>
  );
}
