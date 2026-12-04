import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { barberInputSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const barbers = await prisma.barber.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { appointments: true } } },
    });
    return NextResponse.json({ barbers });
  } catch (error) {
    console.error("GET /api/admin/barbers error:", error);
    return NextResponse.json({ error: "Erro ao carregar barbeiros." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = barberInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.barber.aggregate({ _max: { sortOrder: true } });
    const barber = await prisma.barber.create({
      data: {
        name: parsed.data.name,
        specialty: parsed.data.specialty || null,
        bio: parsed.data.bio || null,
        phone: parsed.data.phone || null,
        avatarUrl: parsed.data.avatarUrl || null,
        active: parsed.data.active ?? true,
        sortOrder: parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return NextResponse.json({ barber }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/barbers error:", error);
    return NextResponse.json({ error: "Erro ao cadastrar barbeiro." }, { status: 500 });
  }
}
