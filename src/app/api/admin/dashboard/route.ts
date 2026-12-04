import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getShopNowParts } from "@/lib/format";
import { DATE_REGEX } from "@/lib/validators";
import { buildAdminReminderWhatsAppUrl, buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const nowParts = getShopNowParts();
    const dateParam = searchParams.get("date");
    const date = dateParam && DATE_REGEX.test(dateParam) ? dateParam : nowParts.dateStr;
    const barberId = searchParams.get("barberId") || "ALL";
    const monthPrefix = date.slice(0, 7); // YYYY-MM

    const [settings, barbers, dayAppointments, monthAppointments, unreadAppointments] =
      await Promise.all([
        prisma.shopSettings.findUnique({ where: { id: "default" } }),
        prisma.barber.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
        prisma.appointment.findMany({
          where: {
            date,
            ...(barberId !== "ALL" ? { barberId } : {}),
          },
          include: {
            barber: { select: { id: true, name: true } },
            service: { select: { id: true, name: true } },
          },
          orderBy: [{ startTime: "asc" }, { createdAt: "asc" }],
        }),
        prisma.appointment.findMany({
          where: {
            date: { startsWith: monthPrefix },
            ...(barberId !== "ALL" ? { barberId } : {}),
          },
          select: { status: true, priceCents: true },
        }),
        prisma.appointment.findMany({
          where: { isReadByAdmin: false },
          include: {
            barber: { select: { name: true } },
            service: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

    const shopName = settings?.shopName || "João Barbershop";

    const dayCompletedCents = dayAppointments
      .filter((a) => a.status === "COMPLETED")
      .reduce((acc, a) => acc + a.priceCents, 0);
    const dayExpectedCents = dayAppointments
      .filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED")
      .reduce((acc, a) => acc + a.priceCents, 0);

    const monthCompletedCents = monthAppointments
      .filter((a) => a.status === "COMPLETED")
      .reduce((acc, a) => acc + a.priceCents, 0);
    const monthExpectedCents = monthAppointments
      .filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED")
      .reduce((acc, a) => acc + a.priceCents, 0);

    const statusCounts = {
      CONFIRMED: dayAppointments.filter((a) => a.status === "CONFIRMED").length,
      COMPLETED: dayAppointments.filter((a) => a.status === "COMPLETED").length,
      CANCELLED: dayAppointments.filter((a) => a.status === "CANCELLED").length,
      NO_SHOW: dayAppointments.filter((a) => a.status === "NO_SHOW").length,
    };

    const appointments = dayAppointments.map((a) => {
      const serviceLabel = a.servicesSummary || a.service.name;
      return {
        ...a,
        service: { ...a.service, name: serviceLabel },
        chatUrl: buildWhatsAppUrl(
          a.customerPhone,
          `Olá, ${a.customerName}! Aqui é da ${shopName}.`
        ),
        reminderUrl: buildAdminReminderWhatsAppUrl({
          customerPhone: a.customerPhone,
          customerName: a.customerName,
          shopName,
          serviceName: serviceLabel,
          barberName: a.barber.name,
          date: a.date,
          startTime: a.startTime,
        }),
      };
    });

    return NextResponse.json({
      date,
      month: monthPrefix,
      today: nowParts.dateStr,
      shopName,
      barbers,
      appointments,
      summary: {
        dayTotalCount: dayAppointments.length,
        dayCompletedCents,
        dayExpectedCents,
        monthCompletedCents,
        monthExpectedCents,
        monthTotalCount: monthAppointments.filter((a) => a.status !== "CANCELLED").length,
        statusCounts,
      },
      unreadCount: unreadAppointments.length,
      unreadAppointments,
    });
  } catch (error) {
    console.error("GET /api/admin/dashboard error:", error);
    return NextResponse.json({ error: "Erro ao carregar painel." }, { status: 500 });
  }
}
