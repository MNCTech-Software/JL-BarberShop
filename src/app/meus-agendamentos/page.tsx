import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/layout/PublicShell";
import { MyBookingsClient } from "@/components/customer/MyBookingsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meus Agendamentos",
};

export default async function MyBookingsPage() {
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
