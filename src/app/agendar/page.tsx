import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getShopNowParts } from "@/lib/format";
import { PublicShell } from "@/components/layout/PublicShell";
import { BookingWizard } from "@/components/booking/BookingWizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Novo Agendamento",
};

export default async function AgendarPage(props: {
  searchParams: Promise<{ serviceId?: string }>;
}) {
  const searchParams = await props.searchParams;

  const [settings, services, barbers, workingHours] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "default" } }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        durationMin: true,
      },
    }),
    prisma.barber.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        specialty: true,
        bio: true,
      },
    }),
    prisma.workingHour.findMany({
      where: { scopeKey: "SHOP" },
      orderBy: { dayOfWeek: "asc" },
      select: {
        dayOfWeek: true,
        isOpen: true,
        startTime: true,
        endTime: true,
      },
    }),
  ]);

  const safeSettings = settings ?? {
    shopName: "João Barbershop",
    whatsappNumber: "5511999999999",
    address: null,
    cancelMinHours: 2,
    slotIntervalMin: 15,
    bookingHorizonDays: 30,
  };

  const { dateStr } = getShopNowParts();

  return (
    <PublicShell
      shopName={safeSettings.shopName}
      pageTitle="Novo Agendamento"
      hideInstallBanner
    >
      <BookingWizard
        settings={safeSettings}
        services={services}
        barbers={barbers}
        workingHours={workingHours}
        initialDate={dateStr}
        preselectedServiceId={searchParams.serviceId}
      />
    </PublicShell>
  );
}
