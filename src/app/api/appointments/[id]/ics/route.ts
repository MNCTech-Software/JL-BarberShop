import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildAppointmentIcs } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const [appointment, settings] = await Promise.all([
      prisma.appointment.findUnique({
        where: { id },
        include: {
          barber: { select: { name: true } },
          service: { select: { name: true } },
        },
      }),
      prisma.shopSettings.findUnique({ where: { id: "default" } }),
    ]);

    if (!appointment) {
      return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
    }

    const icsContent = buildAppointmentIcs({
      id: appointment.id,
      code: appointment.code,
      shopName: settings?.shopName || "João Barbershop",
      address: settings?.address,
      serviceName: appointment.servicesSummary || appointment.service.name,
      barberName: appointment.barber.name,
      customerName: appointment.customerName,
      date: appointment.date,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
    });

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="agendamento-${appointment.code}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/appointments/[id]/ics error:", error);
    return NextResponse.json({ error: "Erro ao gerar calendário .ics." }, { status: 500 });
  }
}
