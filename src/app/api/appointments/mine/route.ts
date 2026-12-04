import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getPhoneLookupVariants,
  getShopNowParts,
  hoursUntilAppointment,
  timeToMinutes,
} from "@/lib/format";
import { buildCustomerConfirmWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phoneParam = searchParams.get("phone") ?? "";
    const variants = getPhoneLookupVariants(phoneParam);

    if (variants.length === 0 || phoneParam.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Informe um número de WhatsApp válido com DDD." },
        { status: 400 }
      );
    }

    const [settings, appointments] = await Promise.all([
      prisma.shopSettings.findUnique({ where: { id: "default" } }),
      prisma.appointment.findMany({
        where: {
          customerPhone: { in: variants },
        },
        include: {
          barber: { select: { id: true, name: true, specialty: true } },
          service: { select: { id: true, name: true } },
        },
        orderBy: [{ date: "desc" }, { startTime: "desc" }],
        take: 50,
      }),
    ]);

    const cancelMinHours = settings?.cancelMinHours ?? 2;
    const shopName = settings?.shopName ?? "João Barbershop";
    const shopWhatsapp = settings?.whatsappNumber ?? "5511999999999";
    const nowParts = getShopNowParts();

    const enriched = appointments.map((appt) => {
      const isUpcoming =
        appt.status === "CONFIRMED" &&
        (appt.date > nowParts.dateStr ||
          (appt.date === nowParts.dateStr && timeToMinutes(appt.endTime) >= nowParts.minutes));

      const hoursLeft = hoursUntilAppointment(appt.date, appt.startTime);
      const canCancel = appt.status === "CONFIRMED" && hoursLeft >= cancelMinHours;
      const serviceLabel = appt.servicesSummary || appt.service.name;

      return {
        ...appt,
        service: { ...appt.service, name: serviceLabel },
        isUpcoming,
        canCancel,
        cancelMinHours,
        icsUrl: `/api/appointments/${appt.id}/ics`,
        whatsappUrl: buildCustomerConfirmWhatsAppUrl({
          shopWhatsapp,
          shopName,
          code: appt.code,
          customerName: appt.customerName,
          serviceName: serviceLabel,
          barberName: appt.barber.name,
          date: appt.date,
          startTime: appt.startTime,
          priceCents: appt.priceCents,
        }),
      };
    });

    const upcoming = enriched
      .filter((a) => a.isUpcoming)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    const history = enriched.filter((a) => !a.isUpcoming);

    return NextResponse.json({
      cancelMinHours,
      upcoming,
      history,
    });
  } catch (error) {
    console.error("GET /api/appointments/mine error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar seus agendamentos." },
      { status: 500 }
    );
  }
}
