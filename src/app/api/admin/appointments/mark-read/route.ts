import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const result = await prisma.appointment.updateMany({
      where: { isReadByAdmin: false },
      data: { isReadByAdmin: true },
    });

    return NextResponse.json({ updated: result.count });
  } catch (error) {
    console.error("POST /api/admin/appointments/mark-read error:", error);
    return NextResponse.json({ error: "Erro ao marcar notificações como lidas." }, { status: 500 });
  }
}
