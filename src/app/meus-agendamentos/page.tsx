import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { PREVIEW_SETTINGS } from "@/lib/preview-data";
import { PublicShell } from "@/components/layout/PublicShell";
import { MyBookingsClient } from "@/components/customer/MyBookingsClient";

export const metadata: Metadata = {
  title: "Meus Agendamentos",
};

export default async function MyBookingsPage() {
  if (IS_STATIC_PREVIEW) {
    return (
      <PublicShell shopName={PREVIEW_SETTINGS.shopName} pageTitle="Meus Agendamentos">
        <MyBookingsClient />
      </PublicShell>
    );
  }

  await connection();

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
  return (
    <PublicShell
      shopName={settings?.shopName || "João Barbershop"}
      pageTitle="Meus Agendamentos"
    >
      <MyBookingsClient />
    </PublicShell>
  );
}
