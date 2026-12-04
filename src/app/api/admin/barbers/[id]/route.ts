import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { barberInputSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = barberInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.barber.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Barbeiro não encontrado." }, { status: 404 });
    }

    const barber = await prisma.barber.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ barber });
  } catch (error) {
    console.error("PATCH /api/admin/barbers/[id] error:", error);
    return NextResponse.json({ error: "Erro ao atualizar barbeiro." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const count = await prisma.appointment.count({ where: { barberId: id } });

    if (count > 0) {
      const barber = await prisma.barber.update({
        where: { id },
        data: { active: false },
      });
      return NextResponse.json({
        softDeleted: true,
        barber,
        message: "Barbeiro possui agendamentos vinculados e foi desativado para preservar o histórico.",
      });
    }

    await prisma.barber.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/barbers/[id] error:", error);
    return NextResponse.json({ error: "Erro ao excluir barbeiro." }, { status: 500 });
  }
}
