"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  ChevronRight,
  Clock,
  Crown,
  Loader2,
  MapPin,
  Plus,
  Scissors,
  Sparkles,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import {
  formatCurrency,
  formatDateBR,
  readCustomerProfile,
} from "@/lib/format";
import { apiFetch } from "@/lib/api-client";

interface HomeServicePreview {
  id: string;
  name: string;
  priceCents: number;
  durationMin: number;
}

interface HomeHubProps {
  shopName: string;
  address: string | null;
  services: HomeServicePreview[];
  lowestPlanPriceCents: number | null;
  plansCount: number;
}

interface UpcomingAppt {
  id: string;
  code: string;
  date: string;
  startTime: string;
  endTime: string;
  priceCents: number;
  service: { name: string };
  barber: { name: string };
}

export function HomeHubClient({
  shopName,
  address,
  services,
  lowestPlanPriceCents,
  plansCount,
}: HomeHubProps) {
  const [customerName, setCustomerName] = useState<string>("");
  const [upcoming, setUpcoming] = useState<UpcomingAppt[]>([]);
  const [loadingAppts, setLoadingAppts] = useState<boolean>(true);
  const [hasSavedPhone, setHasSavedPhone] = useState<boolean>(false);

  useEffect(() => {
    const profile = readCustomerProfile();
    if (!profile || profile.phone.replace(/\D/g, "").length < 10) {
      setLoadingAppts(false);
      return;
    }

    setCustomerName(profile.name || "");
    setHasSavedPhone(true);

    let cancelled = false;
    apiFetch(`/api/appointments/mine?phone=${encodeURIComponent(profile.phone)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.upcoming) {
          setUpcoming(data.upcoming.slice(0, 3));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAppts(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = customerName.trim().split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Saudação sutil quando cliente já salvou perfil */}
      {firstName && (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Bem-vindo de volta</p>
            <h2 className="text-lg font-extrabold text-[#111827]">Olá, {firstName}!</h2>
          </div>
          <Link
            href="/perfil"
            className="text-xs font-semibold text-amber-700 hover:text-amber-800"
          >
            Editar perfil
          </Link>
        </div>
      )}

      {/* BANNER HERO DA BARBEARIA (Contraste escuro #121212 + detalhes #F5B800) */}
      <section className="relative overflow-hidden rounded-3xl bg-[#121212] p-6 sm:p-8 text-white shadow-lg">
        {/* Brilho dourado decorativo sutil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#F5B800]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-[#F5B800]/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <BrandLogo size={76} className="shadow-xl ring-2 ring-[#F5B800]/30 rounded-full" />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B800]/35 bg-[#F5B800]/15 px-3 py-0.5 text-[11px] font-bold tracking-wide text-[#F5B800]">
                <Sparkles className="h-3 w-3" />
                {shopName}
              </span>
              <h1 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                Imagem • Presença • Confiança
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-zinc-300 sm:text-sm">
                Agende seu corte, barba ou assinatura mensal sem complicação e com horários em tempo
                real.
              </p>
              {address && (
                <p className="mt-2.5 flex items-center gap-1.5 text-xs text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F5B800]" />
                  <span>{address}</span>
                </p>
              )}
            </div>
          </div>

          {/* CTA Desktop no Hero */}
          <div className="hidden sm:flex shrink-0">
            <Link
              href="/agendar"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-3.5 text-sm font-extrabold text-[#111827] shadow-md transition hover:bg-[#F5B800] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 stroke-[2.8]" />
              Novo Agendamento
            </Link>
          </div>
        </div>
      </section>

      {/* GRID PRINCIPAL RESPONSIVO */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* PRÓXIMOS AGENDAMENTOS (7 colunas no desktop) */}
        <section className="lg:col-span-7 flex flex-col rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#111827]">Próximos Agendamentos</h2>
                <p className="text-xs text-[#6B7280]">Seus horários confirmados</p>
              </div>
            </div>

            <Link
              href="/meus-agendamentos"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800"
            >
              Ver tudo
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex-1">
            {loadingAppts ? (
              <div className="flex items-center justify-center py-10 text-[#6B7280]">
                <Loader2 className="h-5 w-5 animate-spin text-[#EAB308]" />
              </div>
            ) : upcoming.length > 0 ? (
              <div className="space-y-3">
                {upcoming.map((appt) => (
                  <Link
                    key={appt.id}
                    href="/meus-agendamentos"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F7F7F8]/70 p-3.5 transition hover:border-amber-300 hover:bg-amber-50/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          {formatDateBR(appt.date)} · {appt.startTime}
                        </span>
                        <span className="font-mono text-[11px] text-[#6B7280]">{appt.code}</span>
                      </div>
                      <p className="mt-1.5 truncate text-sm font-bold text-[#111827]">
                        {appt.service.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#6B7280]">
                        <User className="h-3 w-3 text-amber-600" />
                        {appt.barber.name} · {formatCurrency(appt.priceCents)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F7F7F8]/60 px-5 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-xs ring-1 ring-[#E5E7EB]">
                  <CalendarPlus className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#111827]">
                  {hasSavedPhone
                    ? "Você não tem horários marcados no momento"
                    : "Pronto para o seu próximo corte?"}
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#6B7280]">
                  Escolha seu barbeiro, selecione um ou mais serviços e garanta seu horário em menos
                  de 1 minuto.
                </p>
                <Link
                  href="/agendar"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#EAB308] px-4 py-2.5 text-xs font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agendar agora
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* COLUNA DIREITA: CLUBE DE ASSINATURA + ATALHO DE SERVIÇOS (5 colunas) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Card Clube do Assinante / Planos */}
          <Link
            href="/planos"
            className="group relative overflow-hidden rounded-3xl border border-amber-200/90 bg-gradient-to-br from-amber-50 via-[#FFFBEB] to-white p-5 shadow-sm transition hover:border-[#EAB308] hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAB308] text-[#111827] shadow-xs">
                <Crown className="h-5 w-5" />
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-amber-700 shadow-xs ring-1 ring-amber-200 transition group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Clube do Assinante
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#111827]">
                Cortes e Barba Ilimitados
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                {plansCount > 0 && lowestPlanPriceCents !== null
                  ? `Planos mensais a partir de ${formatCurrency(lowestPlanPriceCents)}/mês para manter o visual sempre alinhado.`
                  : "Conheça nossos planos mensais exclusivos com prioridade na agenda."}
              </p>
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
              Conhecer planos
              <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </div>
          </Link>

          {/* Resumo rápido de serviços populares */}
          {services.length > 0 && (
            <section className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scissors className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-extrabold text-[#111827]">Serviços Populares</h3>
                </div>
                <Link
                  href="/agendar"
                  className="text-xs font-bold text-amber-700 hover:text-amber-800"
                >
                  Agendar
                </Link>
              </div>

              <div className="mt-3 divide-y divide-gray-100">
                {services.slice(0, 4).map((svc) => (
                  <Link
                    key={svc.id}
                    href={`/agendar?serviceId=${svc.id}`}
                    className="flex items-center justify-between py-2.5 text-xs transition hover:text-amber-700"
                  >
                    <div>
                      <p className="font-bold text-[#111827]">{svc.name}</p>
                      <p className="flex items-center gap-1 text-[11px] text-[#6B7280]">
                        <Clock className="h-3 w-3" />
                        {svc.durationMin} min
                      </p>
                    </div>
                    <span className="font-extrabold text-[#111827]">
                      {formatCurrency(svc.priceCents)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* CTA PRINCIPAL FIXO NA BASE NO MOBILE (< 1024px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7EB] bg-white/95 p-4 backdrop-blur-md pb-safe lg:hidden">
        <Link
          href="/agendar"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-3.5 text-sm font-extrabold text-[#111827] shadow-md transition hover:bg-[#D97706] hover:text-white active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 stroke-[2.8]" />
          Novo Agendamento
        </Link>
      </div>
    </div>
  );
}
