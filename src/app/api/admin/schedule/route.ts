import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { updateScheduleSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scopeKey = searchParams.get("scopeKey") || "SHOP";

    const [settings, shopHours, customHours] = await Promise.all([
      prisma.shopSettings.findUnique({ where: { id: "default" } }),
      prisma.workingHour.findMany({
        where: { scopeKey: "SHOP" },
        orderBy: { dayOfWeek: "asc" },
      }),
      scopeKey !== "SHOP"
        ? prisma.workingHour.findMany({
            where: { scopeKey },
            orderBy: { dayOfWeek: "asc" },
          })
        : Promise.resolve([]),
    ]);

    const hasCustomSchedule = scopeKey !== "SHOP" && customHours.length > 0;
    const effectiveHours = hasCustomSchedule ? customHours : shopHours;

    // Garante sempre 7 dias ordenados (0..6)
    const days = Array.from({ length: 7 }, (_, dayOfWeek) => {
      const found = effectiveHours.find((h) => h.dayOfWeek === dayOfWeek);
      return (
        found ?? {
          dayOfWeek,
          isOpen: dayOfWeek !== 0,
          startTime: "09:00",
          endTime: "19:00",
          breakStart: dayOfWeek >= 1 && dayOfWeek <= 5 ? "12:00" : null,
          breakEnd: dayOfWeek >= 1 && dayOfWeek <= 5 ? "13:00" : null,
        }
      );
    });

    return NextResponse.json({
      scopeKey,
      hasCustomSchedule,
      days,
      settings,
    });
  } catch (error) {
    console.error("GET /api/admin/schedule error:", error);
    return NextResponse.json({ error: "Erro ao carregar expediente." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de expediente inválidos." },
        { status: 400 }
      );
    }

    const { scopeKey, days, settings } = parsed.data;
    const barberId = scopeKey === "SHOP" ? null : scopeKey;

    await prisma.$transaction(async (tx) => {
      for (const d of days) {
        await tx.workingHour.upsert({
          where: {
            scopeKey_dayOfWeek: {
              scopeKey,
              dayOfWeek: d.dayOfWeek,
            },
          },
          update: {
            barberId,
            isOpen: d.isOpen,
            startTime: d.startTime,
            endTime: d.endTime,
            breakStart: d.breakStart || null,
            breakEnd: d.breakEnd || null,
          },
          create: {
            scopeKey,
            barberId,
            dayOfWeek: d.dayOfWeek,
            isOpen: d.isOpen,
            startTime: d.startTime,
            endTime: d.endTime,
            breakStart: d.breakStart || null,
            breakEnd: d.breakEnd || null,
          },
        });
      }

      if (settings) {
        await tx.shopSettings.upsert({
          where: { id: "default" },
          update: {
            shopName: settings.shopName,
            whatsappNumber: normalizePhone(settings.whatsappNumber),
            address: settings.address || null,
            cancelMinHours: settings.cancelMinHours,
            slotIntervalMin: settings.slotIntervalMin,
            bookingHorizonDays: settings.bookingHorizonDays,
          },
          create: {
            id: "default",
            shopName: settings.shopName,
            whatsappNumber: normalizePhone(settings.whatsappNumber),
            address: settings.address || null,
            cancelMinHours: settings.cancelMinHours,
            slotIntervalMin: settings.slotIntervalMin,
            bookingHorizonDays: settings.bookingHorizonDays,
          },
        });
      }
    });

    const updatedSettings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
    return NextResponse.json({ ok: true, settings: updatedSettings });
  } catch (error) {
    console.error("PUT /api/admin/schedule error:", error);
    return NextResponse.json({ error: "Erro ao salvar expediente." }, { status: 500 });
  }
}
