import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProfileClient } from "@/components/customer/ProfileClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meu Perfil",
};

export default async function ProfilePage() {
  const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
  return (
    <PublicShell shopName={settings?.shopName || "João Barbershop"} pageTitle="Meu Perfil">
      <ProfileClient />
    </PublicShell>
  );
}
