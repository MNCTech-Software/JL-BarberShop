import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { parseBenefits } from "@/lib/format";
import { planInputSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const plans = await prisma.plan.findMany({
      orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }],
    });
    return NextResponse.json({
      plans: plans.map((p) => ({ ...p, benefits: parseBenefits(p.benefits) })),
    });
  } catch (error) {
    console.error("GET /api/admin/plans error:", error);
    return NextResponse.json({ error: "Erro ao carregar planos." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = planInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.plan.aggregate({ _max: { sortOrder: true } });
    const created = await prisma.plan.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        benefits: JSON.stringify(parsed.data.benefits),
        priceCents: parsed.data.priceCents,
        billingCycle: parsed.data.billingCycle,
        highlight: parsed.data.highlight ?? false,
        active: parsed.data.active ?? true,
        sortOrder: parsed.data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return NextResponse.json(
      { plan: { ...created, benefits: parseBenefits(created.benefits) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/plans error:", error);
    return NextResponse.json({ error: "Erro ao criar plano." }, { status: 500 });
  }
}
