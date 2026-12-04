import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getShopNowParts } from "@/lib/format";
import { createTimeBlockSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const includePast = searchParams.get("includePast") === "true";
    const nowParts = getShopNowParts();

    const [blocks, barbers] = await Promise.all([
      prisma.timeBlock.findMany({
        where: includePast ? {} : { date: { gte: nowParts.dateStr } },
        include: {
          barber: { select: { id: true, name: true } },
        },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      }),
      prisma.barber.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
    ]);

    return NextResponse.json({ blocks, barbers, today: nowParts.dateStr });
  } catch (error) {
    console.error("GET /api/admin/blocks error:", error);
    return NextResponse.json({ error: "Erro ao listar bloqueios." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createTimeBlockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de bloqueio inválidos." },
        { status: 400 }
      );
    }

    const { barberId, date, allDay, startTime, endTime, reason } = parsed.data;
    const normalizedBarberId = !barberId || barberId === "ALL" ? null : barberId;

    const block = await prisma.timeBlock.create({
      data: {
        barberId: normalizedBarberId,
        date,
        allDay,
        startTime: allDay ? "00:00" : startTime,
        endTime: allDay ? "23:59" : endTime,
        reason,
      },
      include: {
        barber: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ block }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/blocks error:", error);
    return NextResponse.json({ error: "Erro ao criar bloqueio de horário." }, { status: 500 });
  }
}
