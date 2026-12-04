import Link from "next/link";
import { WifiOff } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F7F8] px-6 text-center">
      <div className="w-full max-w-sm rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="mx-auto flex justify-center">
          <BrandLogo size={64} />
        </div>
        <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#111827]">Você está sem conexão</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          Para consultar horários em tempo real e confirmar agendamentos na João Barbershop,
          reconecte-se à internet.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-[#EAB308] px-5 py-3 text-sm font-bold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white"
        >
          Tentar novamente
        </Link>
      </div>
    </div>
  );
}
