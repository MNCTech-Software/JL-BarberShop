export interface PreviewSettings {
  shopName: string;
  whatsappNumber: string;
  address: string | null;
  cancelMinHours: number;
  slotIntervalMin: number;
  bookingHorizonDays: number;
}

export interface PreviewService {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
  active: boolean;
  sortOrder: number;
}

export interface PreviewBarber {
  id: string;
  name: string;
  specialty: string | null;
  bio: string | null;
  phone: string | null;
  active: boolean;
  sortOrder: number;
}

export interface PreviewPlan {
  id: string;
  name: string;
  description: string;
  benefits: string[];
  priceCents: number;
  billingCycle: "MONTHLY" | "QUARTERLY" | "YEARLY";
  highlight: boolean;
  active: boolean;
  sortOrder: number;
}

export interface PreviewWorkingHour {
  scopeKey: string;
  dayOfWeek: number;
  isOpen: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

export const PREVIEW_SETTINGS: PreviewSettings = {
  shopName: "João Barbershop",
  whatsappNumber: "5581999999999",
  address: "Rua Rio Jaratuba, 27 - Ipsep, Recife - PE",
  cancelMinHours: 2,
  slotIntervalMin: 15,
  bookingHorizonDays: 30,
};

export const PREVIEW_BARBERS: PreviewBarber[] = [
  {
    id: "barber-joao-lucas",
    name: "João Lucas",
    specialty: "Degradê, Navalhado & Visagismo",
    bio: "Fundador da João Barbershop. Mais de 8 anos trazendo precisão no fade e acabamento na navalha.",
    phone: "5581999999999",
    active: true,
    sortOrder: 1,
  },
  {
    id: "barber-rafael-costa",
    name: "Rafael Costa",
    specialty: "Barba Clássica, Tesoura & Estilo",
    bio: "Especialista em barboterapia com toalha quente e cortes sociais modernos.",
    phone: "5581999999999",
    active: true,
    sortOrder: 2,
  },
];

export const PREVIEW_SERVICES: PreviewService[] = [
  {
    id: "svc-corte-masculino",
    name: "Corte Masculino",
    description: "Degradê, social ou na tesoura com lavagem e finalização.",
    priceCents: 4500,
    durationMin: 30,
    active: true,
    sortOrder: 1,
  },
  {
    id: "svc-barba-completa",
    name: "Barba Completa",
    description: "Modelagem na navalha, toalha quente e óleo hidratante.",
    priceCents: 3500,
    durationMin: 30,
    active: true,
    sortOrder: 2,
  },
  {
    id: "svc-corte-barba",
    name: "Corte + Barba",
    description: "Combo completo de corte + barboterapia com acabamento premium.",
    priceCents: 7000,
    durationMin: 60,
    active: true,
    sortOrder: 3,
  },
  {
    id: "svc-sobrancelha",
    name: "Sobrancelha na Navalha",
    description: "Limpeza e alinhamento natural preservando o formato.",
    priceCents: 2000,
    durationMin: 15,
    active: true,
    sortOrder: 4,
  },
];

export const PREVIEW_PLANS: PreviewPlan[] = [
  {
    id: "plan-corte-ilimitado",
    name: "Plano Corte Ilimitado",
    description: "Mantenha o corte sempre alinhado durante o mês inteiro sem preocupação.",
    benefits: [
      "Cortes masculinos ilimitados no mês",
      "Agendamento prioritário pelo app",
      "Acabamento (pezinho) incluso sempre que precisar",
      "10% de desconto em pomadas e produtos",
    ],
    priceCents: 11990,
    billingCycle: "MONTHLY",
    highlight: false,
    active: true,
    sortOrder: 1,
  },
  {
    id: "plan-clube-vip",
    name: "Plano Clube VIP (Corte + Barba)",
    description: "A experiência completa da João Barbershop para estar impecável toda semana.",
    benefits: [
      "Corte + Barba ilimitados o mês inteiro",
      "Sobrancelha inclusa em todas as visitas",
      "Toalha quente & barboterapia completa",
      "Prioridade máxima nos horários de sexta e sábado",
      "15% de desconto em toda a linha de produtos",
    ],
    priceCents: 18990,
    billingCycle: "MONTHLY",
    highlight: true,
    active: true,
    sortOrder: 2,
  },
];

export const PREVIEW_WORKING_HOURS: PreviewWorkingHour[] = [
  { scopeKey: "SHOP", dayOfWeek: 0, isOpen: false, startTime: "09:00", endTime: "13:00", breakStart: null, breakEnd: null },
  { scopeKey: "SHOP", dayOfWeek: 1, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
  { scopeKey: "SHOP", dayOfWeek: 2, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
  { scopeKey: "SHOP", dayOfWeek: 3, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
  { scopeKey: "SHOP", dayOfWeek: 4, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
  { scopeKey: "SHOP", dayOfWeek: 5, isOpen: true, startTime: "09:00", endTime: "20:00", breakStart: "12:00", breakEnd: "13:00" },
  { scopeKey: "SHOP", dayOfWeek: 6, isOpen: true, startTime: "09:00", endTime: "17:00", breakStart: null, breakEnd: null },
];
