import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { PREVIEW_PLANS, PREVIEW_SERVICES, PREVIEW_SETTINGS } from "@/lib/preview-data";
import { PublicShell } from "@/components/layout/PublicShell";
import { HomeHubClient } from "@/components/home/HomeHubClient";

export default async function HomePage() {
  if (IS_STATIC_PREVIEW) {
    const activePlans = PREVIEW_PLANS.filter((p) => p.active).sort(
      (a, b) => a.priceCents - b.priceCents
    );
    return (
      <PublicShell shopName={PREVIEW_SETTINGS.shopName} pageTitle={PREVIEW_SETTINGS.shopName}>
        <HomeHubClient
          shopName={PREVIEW_SETTINGS.shopName}
          address={PREVIEW_SETTINGS.address}
          services={PREVIEW_SERVICES.filter((s) => s.active).map((s) => ({
            id: s.id,
            name: s.name,
            priceCents: s.priceCents,
            durationMin: s.durationMin,
          }))}
          lowestPlanPriceCents={activePlans[0]?.priceCents ?? null}
          plansCount={activePlans.length}
        />
      </PublicShell>
    );
  }

  await connection();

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
