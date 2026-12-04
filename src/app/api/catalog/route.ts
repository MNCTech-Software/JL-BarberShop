import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseBenefits } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, services, barbers, plans, workingHours] = await Promise.all([
      prisma.shopSettings.findUnique({ where: { id: "default" } }),
      prisma.service.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.barber.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.plan.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
      }),
      prisma.workingHour.findMany({
        where: { scopeKey: "SHOP" },
        orderBy: { dayOfWeek: "asc" },
      }),
    ]);

    return NextResponse.json({
      settings: settings ?? {
        id: "default",
        shopName: "João Barbershop",
        whatsappNumber: "5511999999999",
        address: null,
        cancelMinHours: 2,
        slotIntervalMin: 15,
        bookingHorizonDays: 30,
      },
      services,
      barbers,
      plans: plans.map((p) => ({
        ...p,
        benefits: parseBenefits(p.benefits),
      })),
      workingHours,
    });
  } catch (error) {
    console.error("GET /api/catalog error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar catálogo da barbearia." },
      { status: 500 }
    );
  }
}
