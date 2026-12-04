import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/layout/PublicShell";
import { HomeHubClient } from "@/components/home/HomeHubClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, services, plans] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "default" } }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        priceCents: true,
        durationMin: true,
      },
    }),
    prisma.plan.findMany({
      where: { active: true },
      orderBy: { priceCents: "asc" },
      select: { priceCents: true },
    }),
  ]);

  const shopName = settings?.shopName || "João Barbershop";

  return (
    <PublicShell shopName={shopName} pageTitle={shopName}>
      <HomeHubClient
        shopName={shopName}
        address={settings?.address ?? null}
        services={services}
        lowestPlanPriceCents={plans[0]?.priceCents ?? null}
        plansCount={plans.length}
      />
    </PublicShell>
  );
}
