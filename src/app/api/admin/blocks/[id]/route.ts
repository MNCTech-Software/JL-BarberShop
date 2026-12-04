import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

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
    const existing = await prisma.timeBlock.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Bloqueio não encontrado." }, { status: 404 });
    }

    await prisma.timeBlock.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/blocks/[id] error:", error);
    return NextResponse.json({ error: "Erro ao remover bloqueio." }, { status: 500 });
  }
}
