import { NextRequest, NextResponse } from "next/server";
import { computeAvailability } from "@/lib/availability";
import { DATE_REGEX } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? "";
    const serviceId = searchParams.get("serviceId") ?? "";
    const serviceIdsRaw = searchParams.get("serviceIds") ?? "";
    const barberId = searchParams.get("barberId") ?? "ANY";

    if (!DATE_REGEX.test(date)) {
      return NextResponse.json(
        { error: "Parâmetro 'date' inválido. Use o formato YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const serviceIds = serviceIdsRaw
      ? serviceIdsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : serviceId
        ? [serviceId]
        : [];

    if (serviceIds.length === 0) {
      return NextResponse.json(
        { error: "Informe ao menos um serviço ('serviceId' ou 'serviceIds')." },
        { status: 400 }
      );
    }

    const result = await computeAvailability({ date, serviceIds, barberId });
    if (!result) {
      return NextResponse.json({ error: "Serviço não encontrado ou inativo." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/availability error:", error);
    return NextResponse.json(
      { error: "Erro ao calcular horários disponíveis." },
      { status: 500 }
    );
  }
}
