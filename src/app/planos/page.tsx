import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { PREVIEW_PLANS, PREVIEW_SETTINGS } from "@/lib/preview-data";
import { parseBenefits } from "@/lib/format";
import { PublicShell } from "@/components/layout/PublicShell";
import { PlansClient } from "@/components/customer/PlansClient";

export const metadata: Metadata = {
  title: "Planos / Clube",
};

export default async function PlansPage() {
  if (IS_STATIC_PREVIEW) {
    return (
      <PublicShell shopName={PREVIEW_SETTINGS.shopName} pageTitle="Planos / Clube">
        <PlansClient
          shopName={PREVIEW_SETTINGS.shopName}
          shopWhatsapp={PREVIEW_SETTINGS.whatsappNumber}
          plans={PREVIEW_PLANS.filter((p) => p.active).map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            benefits: p.benefits,
            priceCents: p.priceCents,
            billingCycle: p.billingCycle,
            highlight: p.highlight,
          }))}
        />
      </PublicShell>
    );
  }

  await connection();

  const [settings, plans] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "default" } }),
    prisma.plan.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
    }),
  ]);

  const shopName = settings?.shopName || "João Barbershop";
  const shopWhatsapp = settings?.whatsappNumber || "5511999999999";

  return (
    <PublicShell shopName={shopName} pageTitle="Planos / Clube">
      <PlansClient
        shopName={shopName}
        shopWhatsapp={shopWhatsapp}
        plans={plans.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          benefits: parseBenefits(p.benefits),
          priceCents: p.priceCents,
          billingCycle: p.billingCycle,
          highlight: p.highlight,
        }))}
      />
    </PublicShell>
  );
}
