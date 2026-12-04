function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsDateTime(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-");
  const [hh, mm] = timeStr.split(":");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function formatUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function buildAppointmentIcs(params: {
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
  const dtStart = formatIcsDateTime(params.date, params.startTime);
  const dtEnd = formatIcsDateTime(params.date, params.endTime);
  const dtStamp = formatUtcStamp(new Date());

  const summary = `${params.serviceName} — ${params.shopName}`;
  const description = [
    `Código: ${params.code}`,
    `Serviço: ${params.serviceName}`,
    `Barbeiro: ${params.barberName}`,
    `Cliente: ${params.customerName}`,
    `Agendado pelo app ${params.shopName}.`,
  ].join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Joao Barbershop//PWA Booking//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${params.id}@joaobarbershop.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=America/Sao_Paulo:${dtStart}`,
    `DTEND;TZID=America/Sao_Paulo:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    ...(params.address ? [`LOCATION:${escapeIcsText(params.address)}`] : []),
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Lembrete: ${params.serviceName} na ${params.shopName} em 30 minutos`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}
