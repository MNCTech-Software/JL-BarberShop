import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPhoneLookupVariants, hoursUntilAppointment } from "@/lib/format";
import { cancelCustomerAppointmentSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = cancelCustomerAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "WhatsApp inválido." },
        { status: 400 }
      );
    }

    const [appointment, settings] = await Promise.all([
      prisma.appointment.findUnique({ where: { id } }),
      prisma.shopSettings.findUnique({ where: { id: "default" } }),
    ]);

    if (!appointment) {
      return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
    }

    const variants = getPhoneLookupVariants(parsed.data.phone);
    if (!variants.includes(appointment.customerPhone)) {
      return NextResponse.json(
        { error: "O número informado não corresponde a este agendamento." },
        { status: 403 }
      );
    }

    if (appointment.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "Este agendamento não pode mais ser cancelado." },
        { status: 400 }
      );
    }

    const cancelMinHours = settings?.cancelMinHours ?? 2;
    const hoursLeft = hoursUntilAppointment(appointment.date, appointment.startTime);

    if (hoursLeft < cancelMinHours) {
      return NextResponse.json(
        {
          error: `Cancelamentos pelo app exigem antecedência mínima de ${cancelMinHours}h. Entre em contato pelo WhatsApp da barbearia.`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    console.error("PATCH /api/appointments/[id]/cancel error:", error);
    return NextResponse.json(
      { error: "Erro ao cancelar agendamento." },
      { status: 500 }
    );
  }
}
