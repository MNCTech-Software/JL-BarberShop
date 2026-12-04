import { formatCurrency, formatDateBR, normalizePhone } from "./format";

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerConfirmWhatsAppUrl(params: {
  shopWhatsapp: string;
  shopName: string;
  code: string;
  customerName: string;
  serviceName: string;
  barberName: string;
  date: string;
  startTime: string;
  priceCents: number;
}): string {
  const msg = [
    `Olá, ${params.shopName}! 💈`,
    `Acabei de fazer um agendamento pelo app:`,
    ``,
    `• Código: *${params.code}*`,
    `• Cliente: *${params.customerName}*`,
    `• Serviço: *${params.serviceName}* (${formatCurrency(params.priceCents)})`,
    `• Barbeiro: *${params.barberName}*`,
    `• Data: *${formatDateBR(params.date)}* às *${params.startTime}*`,
    ``,
    `Até lá!`,
  ].join("\n");

  return buildWhatsAppUrl(params.shopWhatsapp, msg);
}

export function buildPlanWhatsAppUrl(params: {
  shopWhatsapp: string;
  shopName: string;
  planName: string;
  priceCents: number;
}): string {
  const msg = [
    `Olá, ${params.shopName}! 👑`,
    `Tenho interesse em assinar o *${params.planName}* (${formatCurrency(params.priceCents)}/mês).`,
    `Como faço para ativar minha assinatura?`,
  ].join("\n");

  return buildWhatsAppUrl(params.shopWhatsapp, msg);
}

export function buildAdminReminderWhatsAppUrl(params: {
  customerPhone: string;
  customerName: string;
  shopName: string;
  serviceName: string;
  barberName: string;
  date: string;
  startTime: string;
}): string {
  const msg = [
    `Olá, ${params.customerName}! Tudo bem? 💈`,
    `Passando para lembrar do seu agendamento na *${params.shopName}*:`,
    ``,
    `• Serviço: *${params.serviceName}*`,
    `• Profissional: *${params.barberName}*`,
    `• Data: *${formatDateBR(params.date)}* às *${params.startTime}*`,
    ``,
    `Te esperamos lá! Qualquer imprevisto é só avisar por aqui.`,
  ].join("\n");

  return buildWhatsAppUrl(params.customerPhone, msg);
}
