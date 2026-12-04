export const SHOP_TIMEZONE = "America/Sao_Paulo";

export const DAY_NAMES_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DAY_NAMES_FULL = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Confirmado",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

export function formatCurrency(priceCents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(priceCents / 100);
}

/**
 * Normaliza telefone brasileiro para somente dígitos, preservando código 55 quando possível.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

/**
 * Retorna variantes aceitas para consulta (com e sem 55) para não depender de como o cliente digitou.
 */
export function getPhoneLookupVariants(raw: string): string[] {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return [];
  const variants = new Set<string>([digits]);
  if (digits.startsWith("55") && digits.length >= 12) {
    variants.add(digits.slice(2));
  } else if (digits.length === 10 || digits.length === 11) {
    variants.add(`55${digits}`);
  }
  return Array.from(variants);
}

export function formatPhoneBR(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

export function applyPhoneMask(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getShopNowParts(): { dateStr: string; minutes: number; yearMonth: string } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: SHOP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute"));
  return {
    dateStr: `${year}-${month}-${day}`,
    yearMonth: `${year}-${month}`,
    minutes: hour * 60 + minute,
  };
}

export function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

export function addDaysToDateStr(dateStr: string, offsetDays: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + offsetDays, 12, 0, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function formatDateBR(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateShortBR(dateStr: string): string {
  const dow = DAY_NAMES_SHORT[getDayOfWeek(dateStr)];
  const [, m, d] = dateStr.split("-");
  return `${dow}, ${d}/${m}`;
}

/**
 * Calcula diferença em horas entre agora (no fuso da barbearia) e um agendamento (date + startTime).
 */
export function hoursUntilAppointment(dateStr: string, startTime: string): number {
  const nowParts = getShopNowParts();
  const [ny, nm, nd] = nowParts.dateStr.split("-").map(Number);
  const [ay, am, ad] = dateStr.split("-").map(Number);
  const nowMs = Date.UTC(ny, nm - 1, nd, Math.floor(nowParts.minutes / 60), nowParts.minutes % 60);
  const apptMin = timeToMinutes(startTime);
  const apptMs = Date.UTC(ay, am - 1, ad, Math.floor(apptMin / 60), apptMin % 60);
  return (apptMs - nowMs) / (1000 * 60 * 60);
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `JB-${suffix}`;
}

export interface CustomerLocalProfile {
  name: string;
  phone: string;
  email?: string;
}

export const CUSTOMER_PROFILE_KEY = "joao_barbershop_profile_v1";
const LEGACY_PROFILE_KEY = "jl_customer_profile_v1";

export function readCustomerProfile(): CustomerLocalProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(CUSTOMER_PROFILE_KEY) ||
      window.localStorage.getItem(LEGACY_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
    };
  } catch {
    return null;
  }
}

export function saveCustomerProfile(profile: CustomerLocalProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignora storage bloqueado
  }
}

export function clearCustomerProfile(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CUSTOMER_PROFILE_KEY);
    window.localStorage.removeItem(LEGACY_PROFILE_KEY);
  } catch {
    // ignora
  }
}

export function parseBenefits(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    }
    return [];
  } catch {
    return raw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }
}
