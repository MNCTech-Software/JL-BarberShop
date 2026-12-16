import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { PREVIEW_SETTINGS } from "@/lib/preview-data";
import { getShopNowParts } from "@/lib/format";
import { AdminShell } from "@/components/layout/AdminShell";
import { AdminPreviewGuard } from "@/components/admin/AdminPreviewGuard";
import { TimeBlocksClient } from "@/components/admin/TimeBlocksClient";

export default async function AdminBlocksPage() {
  const { dateStr } = getShopNowParts();

  if (IS_STATIC_PREVIEW) {
    return (
      <AdminPreviewGuard shopName={PREVIEW_SETTINGS.shopName}>
        <TimeBlocksClient initialDate={dateStr} />
      </AdminPreviewGuard>
    );
  }

  await connection();

  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });

  return (
    <AdminShell adminName={session.name} shopName={settings?.shopName || "João Barbershop"}>
      <TimeBlocksClient initialDate={dateStr} />
    </AdminShell>
  );
}
