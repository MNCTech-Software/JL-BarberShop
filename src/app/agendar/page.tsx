import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import {
  PREVIEW_BARBERS,
  PREVIEW_SERVICES,
  PREVIEW_SETTINGS,
  PREVIEW_WORKING_HOURS,
} from "@/lib/preview-data";
import { getShopNowParts } from "@/lib/format";
import { PublicShell } from "@/components/layout/PublicShell";
import { BookingWizard } from "@/components/booking/BookingWizard";

export const metadata: Metadata = {
  title: "Novo Agendamento",
};

export default async function AgendarPage() {
  const { dateStr } = getShopNowParts();

  if (IS_STATIC_PREVIEW) {
    return (
      <PublicShell
        shopName={PREVIEW_SETTINGS.shopName}
        pageTitle="Novo Agendamento"
        hideInstallBanner
      >
        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
            </div>
          }
        >
          <BookingWizard
            settings={PREVIEW_SETTINGS}
            services={PREVIEW_SERVICES.filter((s) => s.active).map((s) => ({
              id: s.id,
              name: s.name,
              description: s.description,
              priceCents: s.priceCents,
              durationMin: s.durationMin,
            }))}
            barbers={PREVIEW_BARBERS.filter((b) => b.active).map((b) => ({
              id: b.id,
              name: b.name,
              specialty: b.specialty,
              bio: b.bio,
            }))}
            workingHours={PREVIEW_WORKING_HOURS.map((w) => ({
              dayOfWeek: w.dayOfWeek,
              isOpen: w.isOpen,
              startTime: w.startTime,
              endTime: w.endTime,
            }))}
            initialDate={dateStr}
          />
        </Suspense>
      </PublicShell>
    );
  }

  await connection();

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

  return (
    <PublicShell
      shopName={safeSettings.shopName}
      pageTitle="Novo Agendamento"
      hideInstallBanner
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
          </div>
        }
      >
        <BookingWizard
          settings={safeSettings}
          services={services}
          barbers={barbers}
          workingHours={workingHours}
          initialDate={dateStr}
        />
      </Suspense>
    </PublicShell>
  );
}
