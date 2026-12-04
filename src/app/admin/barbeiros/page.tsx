import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/layout/AdminShell";
import { TeamScheduleClient } from "@/components/admin/TeamScheduleClient";

export const dynamic = "force-dynamic";

export default async function AdminBarbersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });

  return (
    <AdminShell adminName={session.name} shopName={settings?.shopName || "João Barbershop"}>
      <TeamScheduleClient />
    </AdminShell>
  );
}
