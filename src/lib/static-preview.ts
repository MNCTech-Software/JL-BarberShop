import {
  generateBookingCode,
  getDayOfWeek,
  getPhoneLookupVariants,
  getShopNowParts,
  hoursUntilAppointment,
  minutesToTime,
  normalizePhone,
  timeToMinutes,
} from "./format";
import { buildAppointmentIcs } from "./ics";
import {
  PREVIEW_BARBERS,
  PREVIEW_PLANS,
  PREVIEW_SERVICES,
  PREVIEW_SETTINGS,
  PREVIEW_WORKING_HOURS,
  type PreviewBarber,
  type PreviewPlan,
  type PreviewService,
  type PreviewSettings,
  type PreviewWorkingHour,
} from "./preview-data";
import {
  buildAdminReminderWhatsAppUrl,
  buildCustomerConfirmWhatsAppUrl,
  buildWhatsAppUrl,
} from "./whatsapp";

const STORE_KEY = "joao_barbershop_static_preview_v1";
const ADMIN_SESSION_KEY = "joao_barbershop_preview_admin_v1";

interface PreviewAppointment {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  barberId: string;
  serviceId: string;
  servicesSummary: string;
  date: string;
  startTime: string;
  endTime: string;
  priceCents: number;
  durationMin: number;
  status: "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  notes: string | null;
  isReadByAdmin: boolean;
  createdAt: string;
}

interface PreviewTimeBlock {
  id: string;
  barberId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  reason: string;
}

interface PreviewStore {
  settings: PreviewSettings;
  barbers: PreviewBarber[];
  services: PreviewService[];
  plans: PreviewPlan[];
  workingHours: PreviewWorkingHour[];
  appointments: PreviewAppointment[];
  blocks: PreviewTimeBlock[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

function buildIcsDataUrl(params: {
  id: string;
  code: string;
  shopName: string;
  address?: string | null;
  serviceName: string;
  barberName: string;
  customerName: string;
  date: string;
  startTime: string;
  endTime: string;
}): string {
  const ics = buildAppointmentIcs(params);
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

function createInitialStore(): PreviewStore {
  const { dateStr } = getShopNowParts();
  return {
    settings: { ...PREVIEW_SETTINGS },
    barbers: PREVIEW_BARBERS.map((b) => ({ ...b })),
    services: PREVIEW_SERVICES.map((s) => ({ ...s })),
    plans: PREVIEW_PLANS.map((p) => ({ ...p, benefits: [...p.benefits] })),
    workingHours: PREVIEW_WORKING_HOURS.map((w) => ({ ...w })),
    appointments: [
      {
        id: "demo-appt-1",
        code: "JB-DEMO",
        customerName: "Lucas Henrique",
        customerPhone: "5581988881111",
        barberId: PREVIEW_BARBERS[0].id,
        serviceId: PREVIEW_SERVICES[2].id,
        servicesSummary: "Corte + Barba",
        date: dateStr,
        startTime: "10:00",
        endTime: "11:00",
        priceCents: 7000,
        durationMin: 60,
        status: "CONFIRMED",
        notes: "Degradê médio na navalha",
        isReadByAdmin: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: "demo-appt-2",
        code: "JB-VIP2",
        customerName: "Matheus Silva",
        customerPhone: "5581988882222",
        barberId: PREVIEW_BARBERS[1].id,
        serviceId: PREVIEW_SERVICES[0].id,
        servicesSummary: "Corte Masculino",
        date: dateStr,
        startTime: "14:00",
        endTime: "14:30",
        priceCents: 4500,
        durationMin: 30,
        status: "COMPLETED",
        notes: null,
        isReadByAdmin: true,
        createdAt: new Date().toISOString(),
      },
    ],
    blocks: [],
  };
}

function readStore(): PreviewStore {
  if (typeof window === "undefined") return createInitialStore();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      window.localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<PreviewStore>;
    const fallback = createInitialStore();
    return {
      settings: parsed.settings ?? fallback.settings,
      barbers: Array.isArray(parsed.barbers) ? parsed.barbers : fallback.barbers,
      services: Array.isArray(parsed.services) ? parsed.services : fallback.services,
      plans: Array.isArray(parsed.plans) ? parsed.plans : fallback.plans,
      workingHours: Array.isArray(parsed.workingHours)
        ? parsed.workingHours
        : fallback.workingHours,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : fallback.appointments,
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : fallback.blocks,
    };
  } catch {
    return createInitialStore();
  }
}

function writeStore(store: PreviewStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignora storage bloqueado
  }
}

export function isPreviewAdminAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage.getItem(ADMIN_SESSION_KEY));
  } catch {
    return false;
  }
}

export function getPreviewAdminName(): string {
  if (typeof window === "undefined") return "João (Prévia)";
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return "João (Prévia)";
    const parsed = JSON.parse(raw) as { name?: string };
    return parsed.name || "João (Prévia)";
  } catch {
    return "João (Prévia)";
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function resolveWorkingHour(
  store: PreviewStore,
  barberId: string,
  dayOfWeek: number
): PreviewWorkingHour | null {
  const custom = store.workingHours.find(
    (h) => h.scopeKey === barberId && h.dayOfWeek === dayOfWeek
  );
  if (custom) return custom;
  return (
    store.workingHours.find((h) => h.scopeKey === "SHOP" && h.dayOfWeek === dayOfWeek) ?? null
  );
}

function computePreviewAvailability(
  store: PreviewStore,
  params: { date: string; serviceIds: string[]; barberId: string }
) {
  const requestedIds = Array.from(new Set(params.serviceIds.filter(Boolean)));
  const orderedServices = requestedIds
    .map((id) => store.services.find((s) => s.id === id && s.active))
    .filter((s): s is PreviewService => Boolean(s));

  if (orderedServices.length === 0) return null;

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

  const slotIntervalMin = Math.max(5, store.settings.slotIntervalMin || 15);
  const nowParts = getShopNowParts();

  if (params.date < nowParts.dateStr) {
    return {
      date: params.date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: "Data anterior ao dia atual.",
    };
  }

  const isAny = !params.barberId || params.barberId === "ANY";
  const barbers = store.barbers
    .filter((b) => b.active && (isAny || b.id === params.barberId))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  if (barbers.length === 0) {
    return {
      date: params.date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: "Nenhum profissional disponível.",
    };
  }

  const dayOfWeek = getDayOfWeek(params.date);
  const dayBlocks = store.blocks.filter((b) => b.date === params.date);
  const shopAllDayBlock = dayBlocks.find((b) => b.barberId === null && b.allDay);

  if (shopAllDayBlock) {
    return {
      date: params.date,
      service: aggregateService,
      services: servicesSummaryList,
      slotIntervalMin,
      slots: [],
      closedReason: `Fechado: ${shopAllDayBlock.reason}`,
    };
  }

  const isToday = params.date === nowParts.dateStr;
  const minStartToday = nowParts.minutes + 15;
  const slotMap = new Map<string, Set<string>>();
  let anyOpenSchedule = false;

  for (const barber of barbers) {
    const wh = resolveWorkingHour(store, barber.id, dayOfWeek);
    if (!wh || !wh.isOpen) continue;
    anyOpenSchedule = true;

    const barberBlocks = dayBlocks.filter(
      (b) => b.barberId === null || b.barberId === barber.id
    );
    if (barberBlocks.some((b) => b.allDay)) continue;

    const barberAppts = store.appointments.filter(
      (a) =>
        a.date === params.date &&
        a.barberId === barber.id &&
        (a.status === "CONFIRMED" || a.status === "COMPLETED")
    );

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

      const blockedByAppt = barberAppts.some((appt) =>
        overlaps(slotStart, slotEnd, timeToMinutes(appt.startTime), timeToMinutes(appt.endTime))
      );
      if (blockedByAppt) continue;

      const timeStr = minutesToTime(slotStart);
      if (!slotMap.has(timeStr)) slotMap.set(timeStr, new Set());
      slotMap.get(timeStr)!.add(barber.id);
    }
  }

  const slots = Array.from(slotMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, ids]) => ({
      time,
      endTime: minutesToTime(timeToMinutes(time) + totalDurationMin),
      availableBarberIds: Array.from(ids),
    }));

  return {
    date: params.date,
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

export async function handleStaticPreviewRequest(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  const url = new URL(path, "https://preview.local");
  const pathname = url.pathname;
  const store = readStore();

  // 1. GET /api/availability
  if (pathname === "/api/availability" && method === "GET") {
    const date = url.searchParams.get("date") || getShopNowParts().dateStr;
    const barberId = url.searchParams.get("barberId") || "ANY";
    const serviceIdsParam = url.searchParams.get("serviceIds") || "";
    const serviceIdParam = url.searchParams.get("serviceId") || "";
    const serviceIds = serviceIdsParam
      ? serviceIdsParam.split(",").filter(Boolean)
      : serviceIdParam
        ? [serviceIdParam]
        : [];

    const result = computePreviewAvailability(store, { date, serviceIds, barberId });
    if (!result) {
      return jsonResponse({ error: "Serviço não encontrado ou inativo." }, 404);
    }
    return jsonResponse(result);
  }

  // 2. POST /api/appointments
  if (pathname === "/api/appointments" && method === "POST") {
    const body = parseBody(init);
    const serviceIds = Array.isArray(body.serviceIds)
      ? (body.serviceIds as string[])
      : typeof body.serviceId === "string"
        ? [body.serviceId]
        : [];
    const barberId = String(body.barberId || "ANY");
    const date = String(body.date || "");
    const startTime = String(body.startTime || "");
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const notes = typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;

    if (customerName.length < 2 || customerPhone.replace(/\D/g, "").length < 10) {
      return jsonResponse({ error: "Informe seu nome completo e WhatsApp com DDD." }, 400);
    }

    const availability = computePreviewAvailability(store, { date, serviceIds, barberId });
    if (!availability) {
      return jsonResponse({ error: "Serviço não encontrado ou inativo." }, 404);
    }

    const matchedSlot = availability.slots.find((s) => s.time === startTime);
    if (!matchedSlot || matchedSlot.availableBarberIds.length === 0) {
      return jsonResponse(
        { error: "Este horário não está mais disponível. Escolha outro horário." },
        409
      );
    }

    const nowParts = getShopNowParts();
    const phoneVariants = getPhoneLookupVariants(customerPhone);
    const activeExisting = store.appointments.find(
      (appt) =>
        appt.status === "CONFIRMED" &&
        phoneVariants.includes(appt.customerPhone) &&
        (appt.date > nowParts.dateStr ||
          (appt.date === nowParts.dateStr && timeToMinutes(appt.endTime) > nowParts.minutes))
    );

    if (activeExisting) {
      const barberName =
        store.barbers.find((b) => b.id === activeExisting.barberId)?.name || "Profissional";
      return jsonResponse(
        {
          code: "ACTIVE_APPOINTMENT_EXISTS",
          error:
            "Você já possui um agendamento ativo. Para marcar um novo horário, cancele ou aguarde a conclusão do agendamento atual em Meus Agendamentos.",
          activeAppointment: {
            id: activeExisting.id,
            code: activeExisting.code,
            date: activeExisting.date,
            startTime: activeExisting.startTime,
            serviceName: activeExisting.servicesSummary,
            barberName,
          },
        },
        409
      );
    }

    const chosenBarberId =
      barberId === "ANY" ? matchedSlot.availableBarberIds[0] : barberId;
    const chosenBarber =
      store.barbers.find((b) => b.id === chosenBarberId) || store.barbers[0];

    const startMin = timeToMinutes(startTime);
    const endTime = minutesToTime(startMin + availability.service.durationMin);

    const created: PreviewAppointment = {
      id: makeId("appt"),
      code: generateBookingCode(),
      customerName,
      customerPhone: normalizePhone(customerPhone),
      barberId: chosenBarber.id,
      serviceId: availability.service.id,
      servicesSummary: availability.service.name,
      date,
      startTime,
      endTime,
      priceCents: availability.service.priceCents,
      durationMin: availability.service.durationMin,
      status: "CONFIRMED",
      notes,
      isReadByAdmin: false,
      createdAt: new Date().toISOString(),
    };

    store.appointments.unshift(created);
    writeStore(store);

    const whatsappUrl = buildCustomerConfirmWhatsAppUrl({
      shopWhatsapp: store.settings.whatsappNumber,
      shopName: store.settings.shopName,
      code: created.code,
      customerName: created.customerName,
      serviceName: created.servicesSummary,
      barberName: chosenBarber.name,
      date: created.date,
      startTime: created.startTime,
      priceCents: created.priceCents,
    });

    const icsUrl = buildIcsDataUrl({
      id: created.id,
      code: created.code,
      shopName: store.settings.shopName,
      address: store.settings.address,
      serviceName: created.servicesSummary,
      barberName: chosenBarber.name,
      customerName: created.customerName,
      date: created.date,
      startTime: created.startTime,
      endTime: created.endTime,
    });

    return jsonResponse(
      {
        appointment: {
          ...created,
          barber: { id: chosenBarber.id, name: chosenBarber.name },
          service: { id: created.serviceId, name: created.servicesSummary },
        },
        whatsappUrl,
        icsUrl,
      },
      201
    );
  }

  // 3. GET /api/appointments/mine
  if (pathname === "/api/appointments/mine" && method === "GET") {
    const phoneParam = url.searchParams.get("phone") || "";
    const variants = getPhoneLookupVariants(phoneParam);
    if (variants.length === 0 || phoneParam.replace(/\D/g, "").length < 10) {
      return jsonResponse({ error: "Informe um número de WhatsApp válido com DDD." }, 400);
    }

    const nowParts = getShopNowParts();
    const cancelMinHours = store.settings.cancelMinHours ?? 2;

    const mine = store.appointments
      .filter((a) => variants.includes(a.customerPhone))
      .map((appt) => {
        const barber = store.barbers.find((b) => b.id === appt.barberId) || {
          id: appt.barberId,
          name: "Profissional",
        };
        const isUpcoming =
          appt.status === "CONFIRMED" &&
          (appt.date > nowParts.dateStr ||
            (appt.date === nowParts.dateStr &&
              timeToMinutes(appt.endTime) >= nowParts.minutes));
        const hoursLeft = hoursUntilAppointment(appt.date, appt.startTime);
        const canCancel = appt.status === "CONFIRMED" && hoursLeft >= cancelMinHours;

        return {
          ...appt,
          barber: { id: barber.id, name: barber.name },
          service: { id: appt.serviceId, name: appt.servicesSummary },
          isUpcoming,
          canCancel,
          cancelMinHours,
          icsUrl: buildIcsDataUrl({
            id: appt.id,
            code: appt.code,
            shopName: store.settings.shopName,
            address: store.settings.address,
            serviceName: appt.servicesSummary,
            barberName: barber.name,
            customerName: appt.customerName,
            date: appt.date,
            startTime: appt.startTime,
            endTime: appt.endTime,
          }),
          whatsappUrl: buildCustomerConfirmWhatsAppUrl({
            shopWhatsapp: store.settings.whatsappNumber,
            shopName: store.settings.shopName,
            code: appt.code,
            customerName: appt.customerName,
            serviceName: appt.servicesSummary,
            barberName: barber.name,
            date: appt.date,
            startTime: appt.startTime,
            priceCents: appt.priceCents,
          }),
        };
      });

    const upcoming = mine
      .filter((a) => a.isUpcoming)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    const history = mine
      .filter((a) => !a.isUpcoming)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));

    return jsonResponse({ cancelMinHours, upcoming, history });
  }

  // 4. PATCH /api/appointments/:id/cancel
  const cancelMatch = pathname.match(/^\/api\/appointments\/([^/]+)\/cancel$/);
  if (cancelMatch && method === "PATCH") {
    const id = cancelMatch[1];
    const body = parseBody(init);
    const variants = getPhoneLookupVariants(String(body.phone || ""));
    const target = store.appointments.find((a) => a.id === id);

    if (!target || (variants.length > 0 && !variants.includes(target.customerPhone))) {
      return jsonResponse({ error: "Agendamento não encontrado." }, 404);
    }

    target.status = "CANCELLED";
    writeStore(store);
    return jsonResponse({ ok: true });
  }

  // 5. Auth (Preview Admin)
  if (pathname === "/api/auth/login" && method === "POST") {
    const body = parseBody(init);
    const mode = String(body.mode || "pin");
    const validPin = mode === "pin" && String(body.pin || "").trim() === "1234";
    const validPass =
      mode === "password" &&
      String(body.email || "").trim().toLowerCase() === "admin@joaobarbershop.com" &&
      String(body.password || "") === "admin123";

    if (!validPin && !validPass) {
      return jsonResponse(
        {
          error:
            mode === "pin"
              ? "PIN inválido. Na prévia online, utilize o PIN 1234."
              : "Credenciais inválidas. Na prévia online, use admin@joaobarbershop.com / admin123.",
        },
        401
      );
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        ADMIN_SESSION_KEY,
        JSON.stringify({ name: "João (Dono)", role: "OWNER" })
      );
    }
    return jsonResponse({ ok: true, admin: { name: "João (Dono)", role: "OWNER" } });
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    }
    return jsonResponse({ ok: true });
  }

  // 6. Admin Dashboard
  if (pathname === "/api/admin/dashboard" && method === "GET") {
    const nowParts = getShopNowParts();
    const date = url.searchParams.get("date") || nowParts.dateStr;
    const barberId = url.searchParams.get("barberId") || "ALL";
    const monthPrefix = date.slice(0, 7);

    const dayAppointments = store.appointments
      .filter((a) => a.date === date && (barberId === "ALL" || a.barberId === barberId))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const monthAppointments = store.appointments.filter(
      (a) => a.date.startsWith(monthPrefix) && (barberId === "ALL" || a.barberId === barberId)
    );

    const unreadAppointments = store.appointments
      .filter((a) => !a.isReadByAdmin)
      .slice(0, 10)
      .map((a) => ({
        id: a.id,
        code: a.code,
        customerName: a.customerName,
        date: a.date,
        startTime: a.startTime,
        barber: {
          name: store.barbers.find((b) => b.id === a.barberId)?.name || "Profissional",
        },
        service: { name: a.servicesSummary },
      }));

    const enriched = dayAppointments.map((a) => {
      const barber = store.barbers.find((b) => b.id === a.barberId) || {
        id: a.barberId,
        name: "Profissional",
      };
      return {
        ...a,
        barber: { id: barber.id, name: barber.name },
        service: { id: a.serviceId, name: a.servicesSummary },
        chatUrl: buildWhatsAppUrl(
          a.customerPhone,
          `Olá, ${a.customerName}! Aqui é da ${store.settings.shopName}.`
        ),
        reminderUrl: buildAdminReminderWhatsAppUrl({
          customerPhone: a.customerPhone,
          customerName: a.customerName,
          shopName: store.settings.shopName,
          serviceName: a.servicesSummary,
          barberName: barber.name,
          date: a.date,
          startTime: a.startTime,
        }),
      };
    });

    return jsonResponse({
      date,
      month: monthPrefix,
      today: nowParts.dateStr,
      shopName: store.settings.shopName,
      barbers: store.barbers.map((b) => ({ id: b.id, name: b.name, active: b.active })),
      appointments: enriched,
      summary: {
        dayTotalCount: dayAppointments.length,
        dayCompletedCents: dayAppointments
          .filter((a) => a.status === "COMPLETED")
          .reduce((acc, a) => acc + a.priceCents, 0),
        dayExpectedCents: dayAppointments
          .filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED")
          .reduce((acc, a) => acc + a.priceCents, 0),
        monthCompletedCents: monthAppointments
          .filter((a) => a.status === "COMPLETED")
          .reduce((acc, a) => acc + a.priceCents, 0),
        monthExpectedCents: monthAppointments
          .filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED")
          .reduce((acc, a) => acc + a.priceCents, 0),
        monthTotalCount: monthAppointments.filter((a) => a.status !== "CANCELLED").length,
        statusCounts: {
          CONFIRMED: dayAppointments.filter((a) => a.status === "CONFIRMED").length,
          COMPLETED: dayAppointments.filter((a) => a.status === "COMPLETED").length,
          CANCELLED: dayAppointments.filter((a) => a.status === "CANCELLED").length,
          NO_SHOW: dayAppointments.filter((a) => a.status === "NO_SHOW").length,
        },
      },
      unreadCount: unreadAppointments.length,
      unreadAppointments,
    });
  }

  if (pathname === "/api/admin/appointments/mark-read" && method === "POST") {
    store.appointments.forEach((a) => {
      a.isReadByAdmin = true;
    });
    writeStore(store);
    return jsonResponse({ ok: true });
  }

  const adminApptMatch = pathname.match(/^\/api\/admin\/appointments\/([^/]+)$/);
  if (adminApptMatch && method === "PATCH") {
    const id = adminApptMatch[1];
    const body = parseBody(init);
    const target = store.appointments.find((a) => a.id === id);
    if (!target) return jsonResponse({ error: "Agendamento não encontrado." }, 404);
    if (typeof body.status === "string") {
      target.status = body.status as PreviewAppointment["status"];
    }
    if (typeof body.isReadByAdmin === "boolean") {
      target.isReadByAdmin = body.isReadByAdmin;
    }
    writeStore(store);
    return jsonResponse({ appointment: target });
  }

  // 7. Admin Services
  if (pathname === "/api/admin/services") {
    if (method === "GET") {
      return jsonResponse({ services: store.services });
    }
    if (method === "POST") {
      const body = parseBody(init);
      const created: PreviewService = {
        id: makeId("svc"),
        name: String(body.name || "").trim(),
        description: typeof body.description === "string" ? body.description : null,
        priceCents: Number(body.priceCents) || 0,
        durationMin: Number(body.durationMin) || 30,
        active: true,
        sortOrder: store.services.length + 1,
      };
      store.services.push(created);
      writeStore(store);
      return jsonResponse({ service: created }, 201);
    }
  }

  const adminSvcMatch = pathname.match(/^\/api\/admin\/services\/([^/]+)$/);
  if (adminSvcMatch) {
    const id = adminSvcMatch[1];
    const idx = store.services.findIndex((s) => s.id === id);
    if (idx === -1) return jsonResponse({ error: "Serviço não encontrado." }, 404);

    if (method === "PATCH") {
      const body = parseBody(init);
      store.services[idx] = {
        ...store.services[idx],
        ...(typeof body.name === "string" ? { name: body.name } : {}),
        ...(body.description !== undefined
          ? { description: body.description as string | null }
          : {}),
        ...(typeof body.priceCents === "number" ? { priceCents: body.priceCents } : {}),
        ...(typeof body.durationMin === "number" ? { durationMin: body.durationMin } : {}),
        ...(typeof body.active === "boolean" ? { active: body.active } : {}),
      };
      writeStore(store);
      return jsonResponse({ service: store.services[idx] });
    }
    if (method === "DELETE") {
      store.services.splice(idx, 1);
      writeStore(store);
      return jsonResponse({ ok: true, message: "Serviço removido na prévia." });
    }
  }

  // 8. Admin Plans
  if (pathname === "/api/admin/plans") {
    if (method === "GET") {
      return jsonResponse({ plans: store.plans });
    }
    if (method === "POST") {
      const body = parseBody(init);
      const created: PreviewPlan = {
        id: makeId("plan"),
        name: String(body.name || "").trim(),
        description: String(body.description || "").trim(),
        benefits: Array.isArray(body.benefits) ? (body.benefits as string[]) : [],
        priceCents: Number(body.priceCents) || 0,
        billingCycle: (body.billingCycle as PreviewPlan["billingCycle"]) || "MONTHLY",
        highlight: Boolean(body.highlight),
        active: true,
        sortOrder: store.plans.length + 1,
      };
      store.plans.push(created);
      writeStore(store);
      return jsonResponse({ plan: created }, 201);
    }
  }

  const adminPlanMatch = pathname.match(/^\/api\/admin\/plans\/([^/]+)$/);
  if (adminPlanMatch) {
    const id = adminPlanMatch[1];
    const idx = store.plans.findIndex((p) => p.id === id);
    if (idx === -1) return jsonResponse({ error: "Plano não encontrado." }, 404);

    if (method === "PATCH") {
      const body = parseBody(init);
      store.plans[idx] = {
        ...store.plans[idx],
        ...(typeof body.name === "string" ? { name: body.name } : {}),
        ...(typeof body.description === "string" ? { description: body.description } : {}),
        ...(Array.isArray(body.benefits) ? { benefits: body.benefits as string[] } : {}),
        ...(typeof body.priceCents === "number" ? { priceCents: body.priceCents } : {}),
        ...(typeof body.highlight === "boolean" ? { highlight: body.highlight } : {}),
        ...(typeof body.active === "boolean" ? { active: body.active } : {}),
      };
      writeStore(store);
      return jsonResponse({ plan: store.plans[idx] });
    }
    if (method === "DELETE") {
      store.plans.splice(idx, 1);
      writeStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 9. Admin Barbers
  if (pathname === "/api/admin/barbers") {
    if (method === "GET") {
      return jsonResponse({ barbers: store.barbers });
    }
    if (method === "POST") {
      const body = parseBody(init);
      const created: PreviewBarber = {
        id: makeId("barber"),
        name: String(body.name || "").trim(),
        specialty: typeof body.specialty === "string" ? body.specialty : null,
        bio: typeof body.bio === "string" ? body.bio : null,
        phone: typeof body.phone === "string" ? body.phone : null,
        active: true,
        sortOrder: store.barbers.length + 1,
      };
      store.barbers.push(created);
      writeStore(store);
      return jsonResponse({ barber: created }, 201);
    }
  }

  const adminBarberMatch = pathname.match(/^\/api\/admin\/barbers\/([^/]+)$/);
  if (adminBarberMatch) {
    const id = adminBarberMatch[1];
    const idx = store.barbers.findIndex((b) => b.id === id);
    if (idx === -1) return jsonResponse({ error: "Barbeiro não encontrado." }, 404);

    if (method === "PATCH") {
      const body = parseBody(init);
      store.barbers[idx] = {
        ...store.barbers[idx],
        ...(typeof body.name === "string" ? { name: body.name } : {}),
        ...(body.specialty !== undefined ? { specialty: body.specialty as string | null } : {}),
        ...(body.bio !== undefined ? { bio: body.bio as string | null } : {}),
        ...(body.phone !== undefined ? { phone: body.phone as string | null } : {}),
        ...(typeof body.active === "boolean" ? { active: body.active } : {}),
      };
      writeStore(store);
      return jsonResponse({ barber: store.barbers[idx] });
    }
    if (method === "DELETE") {
      store.barbers.splice(idx, 1);
      writeStore(store);
      return jsonResponse({ ok: true, message: "Barbeiro removido na prévia." });
    }
  }

  // 10. Admin Schedule
  if (pathname === "/api/admin/schedule") {
    if (method === "GET") {
      const scopeKey = url.searchParams.get("scopeKey") || "SHOP";
      const days = [0, 1, 2, 3, 4, 5, 6].map((dow) => {
        const specific = store.workingHours.find(
          (w) => w.scopeKey === scopeKey && w.dayOfWeek === dow
        );
        const shopDefault = store.workingHours.find(
          (w) => w.scopeKey === "SHOP" && w.dayOfWeek === dow
        );
        const chosen = specific || shopDefault || PREVIEW_WORKING_HOURS[dow];
        return {
          dayOfWeek: dow,
          isOpen: chosen.isOpen,
          startTime: chosen.startTime,
          endTime: chosen.endTime,
          breakStart: chosen.breakStart,
          breakEnd: chosen.breakEnd,
        };
      });
      return jsonResponse({ scopeKey, days, settings: store.settings });
    }
    if (method === "PUT") {
      const body = parseBody(init);
      const scopeKey = String(body.scopeKey || "SHOP");
      const incomingDays = Array.isArray(body.days)
        ? (body.days as Array<Omit<PreviewWorkingHour, "scopeKey">>)
        : [];
      store.workingHours = store.workingHours.filter((w) => w.scopeKey !== scopeKey);
      for (const d of incomingDays) {
        store.workingHours.push({ scopeKey, ...d });
      }
      if (scopeKey === "SHOP" && body.settings && typeof body.settings === "object") {
        store.settings = { ...store.settings, ...(body.settings as Partial<PreviewSettings>) };
      }
      writeStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 11. Admin Blocks
  if (pathname === "/api/admin/blocks") {
    if (method === "GET") {
      return jsonResponse({
        blocks: store.blocks.map((b) => ({
          ...b,
          barber: b.barberId
            ? (() => {
                const found = store.barbers.find((item) => item.id === b.barberId);
                return found ? { id: found.id, name: found.name } : null;
              })()
            : null,
        })),
        barbers: store.barbers.map((b) => ({ id: b.id, name: b.name })),
      });
    }
    if (method === "POST") {
      const body = parseBody(init);
      const created: PreviewTimeBlock = {
        id: makeId("block"),
        barberId: typeof body.barberId === "string" ? body.barberId : null,
        date: String(body.date || getShopNowParts().dateStr),
        startTime: String(body.startTime || "12:00"),
        endTime: String(body.endTime || "13:00"),
        allDay: Boolean(body.allDay),
        reason: String(body.reason || "Bloqueio").trim(),
      };
      store.blocks.unshift(created);
      writeStore(store);
      return jsonResponse({ block: created }, 201);
    }
  }

  const adminBlockMatch = pathname.match(/^\/api\/admin\/blocks\/([^/]+)$/);
  if (adminBlockMatch && method === "DELETE") {
    const id = adminBlockMatch[1];
    store.blocks = store.blocks.filter((b) => b.id !== id);
    writeStore(store);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Endpoint não suportado no modo prévia." }, 404);
}
