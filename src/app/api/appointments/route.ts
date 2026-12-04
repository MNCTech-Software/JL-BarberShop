import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeAvailability } from "@/lib/availability";
import {
  generateBookingCode,
  getPhoneLookupVariants,
  getShopNowParts,
  minutesToTime,
  normalizePhone,
  timeToMinutes,
} from "@/lib/format";
import { createAppointmentSchema } from "@/lib/validators";
import { buildCustomerConfirmWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

class ActiveAppointmentExistsError extends Error {
  activeAppointment: {
    id: string;
    code: string;
    date: string;
    startTime: string;
    serviceName: string;
    barberName: string;
  };

  constructor(activeAppointment: ActiveAppointmentExistsError["activeAppointment"]) {
    super("ACTIVE_APPOINTMENT_EXISTS");
    this.activeAppointment = activeAppointment;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { serviceId, serviceIds, barberId, date, startTime, customerName, customerPhone, notes } =
      parsed.data;

    const targetServiceIds =
      serviceIds && serviceIds.length > 0 ? serviceIds : serviceId ? [serviceId] : [];

    const availability = await computeAvailability({
      date,
      serviceIds: targetServiceIds,
      barberId,
    });

    if (!availability) {
      return NextResponse.json({ error: "Serviço não encontrado ou inativo." }, { status: 404 });
    }

    const matchedSlot = availability.slots.find((s) => s.time === startTime);
    if (!matchedSlot || matchedSlot.availableBarberIds.length === 0) {
      return NextResponse.json(
        { error: "Este horário não está mais disponível. Escolha outro horário." },
        { status: 409 }
      );
    }

    const startMin = timeToMinutes(startTime);
    const endMin = startMin + availability.service.durationMin;
    const endTime = minutesToTime(endMin);
    const normalizedPhone = normalizePhone(customerPhone);
    const phoneVariants = getPhoneLookupVariants(customerPhone);
    const nowParts = getShopNowParts();

    const created = await prisma.$transaction(async (tx) => {
      // Regra de negócio: apenas 1 agendamento ativo/futuro por cliente (WhatsApp)
      const confirmedForCustomer = await tx.appointment.findMany({
        where: {
          customerPhone: { in: phoneVariants },
          status: "CONFIRMED",
          date: { gte: nowParts.dateStr },
        },
        include: {
          barber: { select: { name: true } },
          service: { select: { name: true } },
        },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      });

      const activeExisting = confirmedForCustomer.find(
        (appt) =>
          appt.date > nowParts.dateStr ||
          (appt.date === nowParts.dateStr && timeToMinutes(appt.endTime) > nowParts.minutes)
      );

      if (activeExisting) {
        throw new ActiveAppointmentExistsError({
          id: activeExisting.id,
          code: activeExisting.code,
          date: activeExisting.date,
          startTime: activeExisting.startTime,
          serviceName: activeExisting.servicesSummary || activeExisting.service.name,
          barberName: activeExisting.barber.name,
        });
      }

      let chosenBarberId = barberId;

      if (barberId === "ANY") {
        const counts = await tx.appointment.groupBy({
          by: ["barberId"],
          where: {
            date,
            barberId: { in: matchedSlot.availableBarberIds },
            status: { in: ["CONFIRMED", "COMPLETED"] },
          },
          _count: { id: true },
        });

        const countMap = new Map<string, number>();
        for (const c of counts) {
          countMap.set(c.barberId, c._count.id);
        }

        const sorted = [...matchedSlot.availableBarberIds].sort(
          (a, b) => (countMap.get(a) ?? 0) - (countMap.get(b) ?? 0)
        );
        chosenBarberId = sorted[0];
      }

      const existing = await tx.appointment.findMany({
        where: {
          date,
          barberId: chosenBarberId,
          status: { in: ["CONFIRMED", "COMPLETED"] },
        },
        select: { startTime: true, endTime: true },
      });

      const hasConflict = existing.some((a) =>
        overlaps(startMin, endMin, timeToMinutes(a.startTime), timeToMinutes(a.endTime))
      );

      if (hasConflict) {
        throw new Error("SLOT_CONFLICT");
      }

      let code = generateBookingCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const dup = await tx.appointment.findUnique({ where: { code } });
        if (!dup) break;
        code = generateBookingCode();
      }

      return tx.appointment.create({
        data: {
          code,
          customerName,
          customerPhone: normalizedPhone,
          barberId: chosenBarberId,
          serviceId: availability.service.id,
          servicesSummary: availability.service.name,
          date,
          startTime,
          endTime,
          priceCents: availability.service.priceCents,
          durationMin: availability.service.durationMin,
          status: "CONFIRMED",
          notes: notes || null,
          isReadByAdmin: false,
        },
        include: {
          barber: { select: { id: true, name: true, specialty: true } },
          service: { select: { id: true, name: true, durationMin: true, priceCents: true } },
        },
      });
    });

    const settings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
    const shopName = settings?.shopName || "João Barbershop";
    const shopWhatsapp = settings?.whatsappNumber || "5511999999999";
    const serviceLabel = created.servicesSummary || created.service.name;

    const whatsappUrl = buildCustomerConfirmWhatsAppUrl({
      shopWhatsapp,
      shopName,
      code: created.code,
      customerName: created.customerName,
      serviceName: serviceLabel,
      barberName: created.barber.name,
      date: created.date,
      startTime: created.startTime,
      priceCents: created.priceCents,
    });

    return NextResponse.json(
      {
        appointment: {
          ...created,
          service: {
            ...created.service,
            name: serviceLabel,
          },
        },
        whatsappUrl,
        icsUrl: `/api/appointments/${created.id}/ics`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ActiveAppointmentExistsError) {
      return NextResponse.json(
        {
          code: "ACTIVE_APPOINTMENT_EXISTS",
          error:
            "Você já possui um agendamento ativo. Para marcar um novo horário, cancele ou aguarde a conclusão do agendamento atual em Meus Agendamentos.",
          activeAppointment: error.activeAppointment,
        },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === "SLOT_CONFLICT") {
      return NextResponse.json(
        {
          code: "SLOT_CONFLICT",
          error: "Ops! Alguém acabou de reservar esse horário. Escolha outro horário.",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/appointments error:", error);
    return NextResponse.json(
      { error: "Não foi possível concluir seu agendamento. Tente novamente." },
      { status: 500 }
    );
  }
}
