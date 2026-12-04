import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { parseBenefits } from "@/lib/format";
import { planInputSchema } from "@/lib/validators";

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
    const parsed = planInputSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.plan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    }

    const { benefits, ...rest } = parsed.data;
    const updated = await prisma.plan.update({
      where: { id },
      data: {
        ...rest,
        ...(benefits !== undefined ? { benefits: JSON.stringify(benefits) } : {}),
      },
    });

    return NextResponse.json({
      plan: { ...updated, benefits: parseBenefits(updated.benefits) },
    });
  } catch (error) {
    console.error("PATCH /api/admin/plans/[id] error:", error);
    return NextResponse.json({ error: "Erro ao atualizar plano." }, { status: 500 });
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
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/plans/[id] error:", error);
    return NextResponse.json({ error: "Erro ao excluir plano." }, { status: 500 });
  }
}
