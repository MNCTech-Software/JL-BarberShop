import { z } from "zod";

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createAppointmentSchema = z
  .object({
    serviceId: z.string().min(1).optional(),
    serviceIds: z.array(z.string().min(1)).min(1).optional(),
    barberId: z.string().min(1, "Selecione um profissional ou Sem preferência."),
    date: z.string().regex(DATE_REGEX, "Data inválida (use YYYY-MM-DD)."),
    startTime: z.string().regex(TIME_REGEX, "Horário inválido (use HH:mm)."),
    customerName: z.string().trim().min(2, "Informe seu nome completo.").max(80),
    customerPhone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um WhatsApp válido com DDD."),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((data) => Boolean(data.serviceId || (data.serviceIds && data.serviceIds.length > 0)), {
    message: "Selecione ao menos um serviço.",
    path: ["serviceIds"],
  });

export const cancelCustomerAppointmentSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe o WhatsApp usado no agendamento."),
});

export const adminLoginSchema = z.union([
  z.object({
    mode: z.literal("password"),
    email: z.string().trim().email("E-mail inválido."),
    password: z.string().min(3, "Informe a senha."),
  }),
  z.object({
    mode: z.literal("pin"),
    pin: z.string().trim().min(4, "Informe o PIN.").max(12),
  }),
]);

export const adminUpdateAppointmentSchema = z.object({
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  notes: z.string().max(300).nullable().optional(),
  isReadByAdmin: z.boolean().optional(),
});

export const createTimeBlockSchema = z
  .object({
    barberId: z.string().nullable().optional(),
    date: z.string().regex(DATE_REGEX, "Data inválida."),
    allDay: z.boolean().default(false),
    startTime: z.string().regex(TIME_REGEX, "Horário inicial inválido.").default("00:00"),
    endTime: z.string().regex(TIME_REGEX, "Horário final inválido.").default("23:59"),
    reason: z.string().trim().min(2, "Informe o motivo do bloqueio.").max(120),
  })
  .refine((data) => data.allDay || data.endTime > data.startTime, {
    message: "Horário final deve ser maior que o horário inicial.",
    path: ["endTime"],
  });

export const serviceInputSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto.").max(80),
  description: z.string().trim().max(240).nullable().optional(),
  priceCents: z.number().int().min(0, "Preço inválido."),
  durationMin: z.number().int().min(5, "Duração mínima 5 min.").max(300),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const planInputSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto.").max(80),
  description: z.string().trim().min(2, "Descrição obrigatória.").max(300),
  benefits: z.array(z.string().trim().min(1)).min(1, "Adicione ao menos 1 benefício."),
  priceCents: z.number().int().min(0, "Preço inválido."),
  billingCycle: z.enum(["MONTHLY", "QUARTERLY", "YEARLY"]).default("MONTHLY"),
  highlight: z.boolean().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const barberInputSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto.").max(80),
  specialty: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(300).nullable().optional(),
  phone: z.string().trim().max(25).nullable().optional(),
  avatarUrl: z.string().trim().max(300).nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const workingHourDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  startTime: z.string().regex(TIME_REGEX),
  endTime: z.string().regex(TIME_REGEX),
  breakStart: z.string().regex(TIME_REGEX).nullable().optional(),
  breakEnd: z.string().regex(TIME_REGEX).nullable().optional(),
});

export const updateScheduleSchema = z.object({
  scopeKey: z.string().min(1), // "SHOP" ou barberId
  days: z.array(workingHourDaySchema).length(7),
  settings: z
    .object({
      shopName: z.string().trim().min(2).max(80),
      whatsappNumber: z.string().trim().min(10).max(20),
      address: z.string().trim().max(200).nullable().optional(),
      cancelMinHours: z.number().int().min(0).max(72),
      slotIntervalMin: z.number().int().min(5).max(60),
      bookingHorizonDays: z.number().int().min(1).max(180),
    })
    .optional(),
});
