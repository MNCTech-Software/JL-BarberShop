import type { WorkingHour } from "@prisma/client";
import { prisma } from "./prisma";
import {
  getDayOfWeek,
  getShopNowParts,
  minutesToTime,
  timeToMinutes,
} from "./format";

export interface AvailableSlot {
  time: string;
  endTime: string;
  availableBarberIds: string[];
}

export interface AvailabilityResult {
  date: string;
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceCents: number;
  };
  services: Array<{
    id: string;
    name: string;
    durationMin: number;
    priceCents: number;
  }>;
  slotIntervalMin: number;
  slots: AvailableSlot[];
  closedReason?: string;
}

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

export function resolveWorkingHourForBarber(
  barberId: string,
  dayOfWeek: number,
  allHours: WorkingHour[]
): WorkingHour | null {
  const custom = allHours.find((h) => h.scopeKey === barberId && h.dayOfWeek === dayOfWeek);
  if (custom) return custom;
  return allHours.find((h) => h.scopeKey === "SHOP" && h.dayOfWeek === dayOfWeek) ?? null;
}

export async function computeAvailability(params: {
  date: string;
  serviceId?: string;
  serviceIds?: string[];
  barberId?: string | null; // "ANY" | null | undefined | specific id
}): Promise<AvailabilityResult | null> {
  const { date, barberId } = params;
  const requestedIds = Array.from(
    new Set(
      (params.serviceIds && params.serviceIds.length > 0
        ? params.serviceIds
        : params.serviceId
          ? [params.serviceId]
          : []
      ).filter(Boolean)
    )
  );

  if (requestedIds.length === 0) return null;

  const isAnyBarber = !barberId || barberId === "ANY";

  const [settings, foundServices] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "default" } }),
    prisma.service.findMany({
      where: { id: { in: requestedIds }, active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  if (foundServices.length === 0) return null;

  // Preserva a ordem selecionada
  const orderedServices = requestedIds
    .map((id) => foundServices.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const totalDurationMin = orderedServices.reduce((acc, s) => acc + s.durationMin, 0);
  const totalPriceCents = orderedServices.reduce((acc, s) => acc + s.priceCents, 0);
  const combinedName = orderedServices.map((s) => s.name).join(" + ");

  const aggregateService = {
    id: orderedServices[0].id,
    name: combinedName,
    durationMin: totalDurationMin,
    priceCents: totalPriceCents,
  };

  const servicesSummaryList = orderedServices.map((s) => ({
    id: s.id,
    name: s.name,
    durationMin: s.durationMin,
    priceCents: s.priceCents,
  }));

  const slotIntervalMin = Math.max(5, settings?.slotIntervalMin ?? 15);
  const nowParts = getShopNowParts();

  if (date < nowParts.dateStr) {
    return {
      date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: "Data anterior ao dia atual.",
    };
  }

  const barbers = await prisma.barber.findMany({
    where: isAnyBarber ? { active: true } : { id: barberId!, active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  if (barbers.length === 0) {
    return {
      date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: "Nenhum profissional disponível.",
    };
  }

  const dayOfWeek = getDayOfWeek(date);
  const barberIds = barbers.map((b) => b.id);

  const [workingHours, appointments, blocks] = await Promise.all([
    prisma.workingHour.findMany({
      where: {
        dayOfWeek,
        scopeKey: { in: ["SHOP", ...barberIds] },
      },
    }),
    prisma.appointment.findMany({
      where: {
        date,
        barberId: { in: barberIds },
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      select: {
        barberId: true,
        startTime: true,
        endTime: true,
      },
    }),
    prisma.timeBlock.findMany({
      where: {
        date,
        OR: [{ barberId: null }, { barberId: { in: barberIds } }],
      },
    }),
  ]);

  const shopAllDayBlock = blocks.find((b) => b.barberId === null && b.allDay);
  if (shopAllDayBlock) {
    return {
      date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: `Fechado: ${shopAllDayBlock.reason}`,
    };
  }

  const isToday = date === nowParts.dateStr;
  const minStartToday = nowParts.minutes + 15;

  const slotMap = new Map<string, Set<string>>();
  let anyOpenSchedule = false;

  for (const barber of barbers) {
    const wh = resolveWorkingHourForBarber(barber.id, dayOfWeek, workingHours);
    if (!wh || !wh.isOpen) continue;
    anyOpenSchedule = true;

    const barberBlocks = blocks.filter((b) => b.barberId === null || b.barberId === barber.id);
    if (barberBlocks.some((b) => b.allDay)) continue;

    const barberAppointments = appointments.filter((a) => a.barberId === barber.id);

    const openMin = timeToMinutes(wh.startTime);
    const closeMin = timeToMinutes(wh.endTime);
    const breakStartMin = wh.breakStart ? timeToMinutes(wh.breakStart) : null;
    const breakEndMin = wh.breakEnd ? timeToMinutes(wh.breakEnd) : null;

    for (
      let cursor = openMin;
      cursor + totalDurationMin <= closeMin;
      cursor += slotIntervalMin
    ) {
      const slotStart = cursor;
      const slotEnd = cursor + totalDurationMin;

      if (isToday && slotStart < minStartToday) continue;

      if (
        breakStartMin !== null &&
        breakEndMin !== null &&
        breakEndMin > breakStartMin &&
        overlaps(slotStart, slotEnd, breakStartMin, breakEndMin)
      ) {
        continue;
      }

      const blockedByTimeBlock = barberBlocks.some((block) =>
        overlaps(slotStart, slotEnd, timeToMinutes(block.startTime), timeToMinutes(block.endTime))
      );
      if (blockedByTimeBlock) continue;

      const blockedByAppt = barberAppointments.some((appt) =>
        overlaps(slotStart, slotEnd, timeToMinutes(appt.startTime), timeToMinutes(appt.endTime))
      );
      if (blockedByAppt) continue;

      const timeStr = minutesToTime(slotStart);
      if (!slotMap.has(timeStr)) {
        slotMap.set(timeStr, new Set());
      }
      slotMap.get(timeStr)!.add(barber.id);
    }
  }

  const slots: AvailableSlot[] = Array.from(slotMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, ids]) => ({
      time,
      endTime: minutesToTime(timeToMinutes(time) + totalDurationMin),
      availableBarberIds: Array.from(ids),
    }));

  return {
    date,
    service: aggregateService,
    services: servicesSummaryList,
    slotIntervalMin,
    slots,
    closedReason: !anyOpenSchedule
      ? "A barbearia não funciona neste dia."
      : slots.length === 0
        ? "Todos os horários estão ocupados ou bloqueados nesta data."
        : undefined,
  };
}
