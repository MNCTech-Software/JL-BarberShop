import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { PREVIEW_SETTINGS } from "@/lib/preview-data";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProfileClient } from "@/components/customer/ProfileClient";

export const metadata: Metadata = {
  title: "Meu Perfil",
};

export default async function ProfilePage() {
  if (IS_STATIC_PREVIEW) {
    return (
      <PublicShell shopName={PREVIEW_SETTINGS.shopName} pageTitle="Meu Perfil">
        <ProfileClient />
      </PublicShell>
    );
  }

  await connection();

  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
  return (
    <PublicShell shopName={settings?.shopName || "João Barbershop"} pageTitle="Meu Perfil">
      <ProfileClient />
    </PublicShell>
  );
}
