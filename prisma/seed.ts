import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminName = process.env.ADMIN_NAME || "João (Dono)";
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@joaobarbershop.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
  const adminPin = process.env.ADMIN_PIN || "1234";
  const defaultWhatsapp = (process.env.DEFAULT_SHOP_WHATSAPP || "5511999999999").replace(/\D/g, "");

  // 1. Configurações da barbearia (garante nome e endereço oficial)
  const officialAddress = "Rua Rio Jaratuba, 27 - Ipsep, Recife - PE";
  const existingSettings = await prisma.shopSettings.findUnique({ where: { id: "default" } });
  if (!existingSettings) {
    await prisma.shopSettings.create({
      data: {
        id: "default",
        shopName: "João Barbershop",
        whatsappNumber: defaultWhatsapp,
        address: officialAddress,
        cancelMinHours: 2,
        slotIntervalMin: 15,
        bookingHorizonDays: 30,
      },
    });
  } else {
    await prisma.shopSettings.update({
      where: { id: "default" },
      data: {
        shopName:
          existingSettings.shopName === "JL BarberShop"
            ? "João Barbershop"
            : existingSettings.shopName,
        address: officialAddress,
      },
    });
  }

  // 2. Administrador inicial (Email/Senha + PIN)
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const pinHash = await bcrypt.hash(adminPin, 10);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { name: adminName },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      pinHash,
      role: "OWNER",
    },
  });

  // 3. Expediente padrão da barbearia (0 = Domingo .. 6 = Sábado)
  const defaultSchedule = [
    { dayOfWeek: 0, isOpen: false, startTime: "09:00", endTime: "13:00", breakStart: null, breakEnd: null },
    { dayOfWeek: 1, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
    { dayOfWeek: 2, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
    { dayOfWeek: 3, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
    { dayOfWeek: 4, isOpen: true, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
    { dayOfWeek: 5, isOpen: true, startTime: "09:00", endTime: "20:00", breakStart: "12:00", breakEnd: "13:00" },
    { dayOfWeek: 6, isOpen: true, startTime: "09:00", endTime: "17:00", breakStart: null, breakEnd: null },
  ];

  for (const day of defaultSchedule) {
    await prisma.workingHour.upsert({
      where: {
        scopeKey_dayOfWeek: {
          scopeKey: "SHOP",
          dayOfWeek: day.dayOfWeek,
        },
      },
      update: {},
      create: {
        scopeKey: "SHOP",
        barberId: null,
        ...day,
      },
    });
  }

  // 4. Barbeiros iniciais (2 barbeiros)
  const existingBarbers = await prisma.barber.count();
  if (existingBarbers === 0) {
    await prisma.barber.createMany({
      data: [
        {
          name: "João Lucas",
          specialty: "Degradê, Navalhado & Visagismo",
          bio: "Fundador da João Barbershop. Mais de 8 anos trazendo precisão no fade e acabamento na navalha.",
          phone: defaultWhatsapp,
          active: true,
          sortOrder: 1,
        },
        {
          name: "Rafael Costa",
          specialty: "Barba Clássica, Tesoura & Estilo",
          bio: "Especialista em barboterapia com toalha quente e cortes sociais modernos.",
          phone: defaultWhatsapp,
          active: true,
          sortOrder: 2,
        },
      ],
    });
  } else {
    // Atualiza bio antiga se ainda mencionar JL BarberShop
    await prisma.barber.updateMany({
      where: { bio: { contains: "JL BarberShop" } },
      data: {
        bio: "Fundador da João Barbershop. Mais de 8 anos trazendo precisão no fade e acabamento na navalha.",
      },
    });
  }

  // 5. Serviços iniciais (4 serviços)
  const existingServices = await prisma.service.count();
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: [
        {
          name: "Corte Masculino",
          description: "Degradê, social ou na tesoura com lavagem e finalização.",
          priceCents: 4500,
          durationMin: 30,
          active: true,
          sortOrder: 1,
        },
        {
          name: "Barba Completa",
          description: "Modelagem na navalha, toalha quente e óleo hidratante.",
          priceCents: 3500,
          durationMin: 30,
          active: true,
          sortOrder: 2,
        },
        {
          name: "Corte + Barba",
          description: "Combo completo de corte + barboterapia com acabamento premium.",
          priceCents: 7000,
          durationMin: 60,
          active: true,
          sortOrder: 3,
        },
        {
          name: "Sobrancelha na Navalha",
          description: "Limpeza e alinhamento natural preservando o formato.",
          priceCents: 2000,
          durationMin: 15,
          active: true,
          sortOrder: 4,
        },
      ],
    });
  }

  // 6. Planos / Assinaturas iniciais (2 planos de exemplo, idempotente)
  const defaultPlans = [
    {
      name: "Plano Corte Ilimitado",
      description: "Mantenha o corte sempre alinhado durante o mês inteiro sem preocupação.",
      benefits: JSON.stringify([
        "Cortes masculinos ilimitados no mês",
        "Agendamento prioritário pelo app",
        "Acabamento (pezinho) incluso sempre que precisar",
        "10% de desconto em pomadas e produtos",
      ]),
      priceCents: 11990,
      billingCycle: "MONTHLY",
      highlight: false,
      active: true,
      sortOrder: 1,
    },
    {
      name: "Plano Clube VIP (Corte + Barba)",
      description: "A experiência completa da João Barbershop para estar impecável toda semana.",
      benefits: JSON.stringify([
        "Corte + Barba ilimitados o mês inteiro",
        "Sobrancelha inclusa em todas as visitas",
        "Toalha quente & barboterapia completa",
        "Prioridade máxima nos horários de sexta e sábado",
        "15% de desconto em toda a linha de produtos",
      ]),
      priceCents: 18990,
      billingCycle: "MONTHLY",
      highlight: true,
      active: true,
      sortOrder: 2,
    },
  ];

  for (const plan of defaultPlans) {
    const existing = await prisma.plan.findFirst({ where: { name: plan.name } });
    if (!existing) {
      await prisma.plan.create({ data: plan });
    } else if (!existing.active || existing.description.includes("JL BarberShop")) {
      await prisma.plan.update({
        where: { id: existing.id },
        data: {
          active: true,
          description: plan.description,
        },
      });
    }
  }

  console.log("✅ Seed concluído com sucesso! João Barbershop pronta para uso.");
}

main()
  .catch((error) => {
    console.error("❌ Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
