"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Scissors,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import {
  addDaysToDateStr,
  applyPhoneMask,
  DAY_NAMES_SHORT,
  formatCurrency,
  formatDateBR,
  getDayOfWeek,
  getShopNowParts,
  readCustomerProfile,
  saveCustomerProfile,
} from "@/lib/format";
import { apiFetch } from "@/lib/api-client";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
}

export interface PublicBarber {
  id: string;
  name: string;
  specialty: string | null;
  bio: string | null;
}

export interface PublicSettings {
  shopName: string;
  whatsappNumber: string;
  address: string | null;
  cancelMinHours: number;
  slotIntervalMin: number;
  bookingHorizonDays: number;
}

export interface PublicWorkingHour {
  dayOfWeek: number;
  isOpen: boolean;
  startTime: string;
  endTime: string;
}

interface BookingWizardProps {
  settings: PublicSettings;
  services: PublicService[];
  barbers: PublicBarber[];
  workingHours: PublicWorkingHour[];
  initialDate: string;
  preselectedServiceId?: string;
}

interface SlotItem {
  time: string;
  endTime: string;
  availableBarberIds: string[];
}

interface ConfirmedBooking {
  appointment: {
    id: string;
    code: string;
    customerName: string;
    customerPhone: string;
    date: string;
    startTime: string;
    endTime: string;
    priceCents: number;
    durationMin: number;
    barber: { id: string; name: string };
    service: { id: string; name: string };
  };
  whatsappUrl: string;
  icsUrl: string;
}

interface ActiveAppointmentConflict {
  id: string;
  code: string;
  date: string;
  startTime: string;
  serviceName: string;
  barberName: string;
}

type SectionKey = "barber" | "services" | "datetime" | "customer" | null;

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function BookingWizard({
  settings,
  services,
  barbers,
  workingHours,
  initialDate,
  preselectedServiceId,
}: BookingWizardProps) {
  const searchParams = useSearchParams();
  const queryServiceId = preselectedServiceId ?? searchParams.get("serviceId") ?? undefined;
  const validPreselected =
    queryServiceId && services.some((s) => s.id === queryServiceId)
      ? [queryServiceId]
      : [];

  const [todayDate, setTodayDate] = useState<string>(initialDate);
  const [openSection, setOpenSection] = useState<SectionKey>("barber");
  const [selectedBarberId, setSelectedBarberId] = useState<string | null>(null);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(validPreselected);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [closedReason, setClosedReason] = useState<string | undefined>(undefined);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);

  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeConflict, setActiveConflict] = useState<ActiveAppointmentConflict | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  // Carrega dados salvos do perfil/último agendamento e atualiza data atual no modo prévia estática
  useEffect(() => {
    const profile = readCustomerProfile();
    if (profile) {
      if (profile.name) setCustomerName(profile.name);
      if (profile.phone) setCustomerPhone(applyPhoneMask(profile.phone));
    }
    if (IS_STATIC_PREVIEW) {
      const liveToday = getShopNowParts().dateStr;
      setTodayDate(liveToday);
      setSelectedDate(liveToday);
    }
  }, []);

  const dateOptions = useMemo(() => {
    const horizon = Math.min(Math.max(settings.bookingHorizonDays || 30, 7), 60);
    const openDays = new Set(workingHours.filter((w) => w.isOpen).map((w) => w.dayOfWeek));

    return Array.from({ length: horizon }, (_, idx) => {
      const dateStr = addDaysToDateStr(todayDate, idx);
      const dow = getDayOfWeek(dateStr);
      const [, m, d] = dateStr.split("-");
      return {
        dateStr,
        dayName: idx === 0 ? "Hoje" : idx === 1 ? "Amanhã" : DAY_NAMES_SHORT[dow],
        dayNum: d,
        monthNum: m,
        isShopOpen: openDays.size === 0 ? true : openDays.has(dow),
      };
    });
  }, [todayDate, settings.bookingHorizonDays, workingHours]);

  // Seleciona automaticamente o primeiro dia aberto na carga inicial se hoje estiver fechado
  useEffect(() => {
    const isTodayOpen = dateOptions.some((d) => d.dateStr === todayDate && d.isShopOpen);
    if (!isTodayOpen) {
      const firstOpen = dateOptions.find((d) => d.isShopOpen);
      if (firstOpen) setSelectedDate(firstOpen.dateStr);
    }
  }, [dateOptions, todayDate]);

  const selectedServices = useMemo(
    () =>
      selectedServiceIds
        .map((id) => services.find((s) => s.id === id))
        .filter((s): s is PublicService => Boolean(s)),
    [selectedServiceIds, services]
  );

  const totalPriceCents = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.priceCents, 0),
    [selectedServices]
  );

  const totalDurationMin = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.durationMin, 0),
    [selectedServices]
  );

  const selectedBarberObj = useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) ?? null,
    [barbers, selectedBarberId]
  );

  const barberLabel =
    selectedBarberId === "ANY"
      ? "Sem preferência (primeiro disponível)"
      : selectedBarberObj
        ? selectedBarberObj.name
        : null;

  // Busca horários disponíveis em tempo real quando houver serviço(s) e profissional
  useEffect(() => {
    if (!selectedBarberId || selectedServiceIds.length === 0) {
      setSlots([]);
      setClosedReason(undefined);
      return;
    }

    let cancelled = false;
    const fetchSlots = async () => {
      setLoadingSlots(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          date: selectedDate,
          serviceIds: selectedServiceIds.join(","),
          barberId: selectedBarberId,
        });
        const res = await apiFetch(`/api/availability?${params.toString()}`, { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setSlots([]);
          setClosedReason(data.error || "Não foi possível carregar horários.");
        } else {
          const nextSlots: SlotItem[] = data.slots || [];
          setSlots(nextSlots);
          setClosedReason(data.closedReason);
          setSelectedSlot((prev) =>
            prev && nextSlots.some((s) => s.time === prev) ? prev : null
          );
        }
      } catch {
        if (!cancelled) {
          setSlots([]);
          setClosedReason("Erro de conexão ao consultar horários.");
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };

    fetchSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedBarberId, selectedServiceIds, selectedDate]);

  const toggleSection = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleSelectBarber = (id: string) => {
    setSelectedBarberId(id);
    setSelectedSlot(null);
    setOpenSection(selectedServiceIds.length > 0 ? "datetime" : "services");
  };

  const handleToggleService = (id: string) => {
    setSelectedSlot(null);
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectSlot = (time: string) => {
    setSelectedSlot(time);
    setErrorMsg(null);
    const hasCustomerData =
      customerName.trim().length >= 2 && customerPhone.replace(/\D/g, "").length >= 10;
    setOpenSection(hasCustomerData ? null : "customer");
  };

  const isCustomerValid =
    customerName.trim().length >= 2 && customerPhone.replace(/\D/g, "").length >= 10;

  const isReadyToBook = Boolean(
    selectedBarberId && selectedServiceIds.length > 0 && selectedSlot && isCustomerValid
  );

  const handleConfirmBooking = async () => {
    if (!isReadyToBook || !selectedBarberId || !selectedSlot) return;

    setSubmitting(true);
    setErrorMsg(null);
    setActiveConflict(null);

    try {
      const res = await apiFetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          barberId: selectedBarberId,
          date: selectedDate,
          startTime: selectedSlot,
          customerName: customerName.trim(),
          customerPhone,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível confirmar o agendamento.");
        if (data.code === "ACTIVE_APPOINTMENT_EXISTS") {
          setActiveConflict(data.activeAppointment ?? null);
          const existingProfile = readCustomerProfile();
          saveCustomerProfile({
            name: customerName.trim(),
            phone: customerPhone,
            email: existingProfile?.email || "",
          });
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (res.status === 409) {
          setSelectedSlot(null);
          setOpenSection("datetime");
        }
        return;
      }

      const existingProfile = readCustomerProfile();
      saveCustomerProfile({
        name: customerName.trim(),
        phone: customerPhone,
        email: existingProfile?.email || "",
      });

      setConfirmed(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetBooking = () => {
    setConfirmed(null);
    setSelectedBarberId(null);
    setSelectedServiceIds([]);
    setSelectedSlot(null);
    setNotes("");
    setErrorMsg(null);
    setActiveConflict(null);
    setOpenSection("barber");
  };

  // TELA DE CONFIRMAÇÃO
  if (confirmed) {
    const { appointment, whatsappUrl, icsUrl } = confirmed;
    return (
      <section className="mx-auto max-w-xl space-y-5">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-amber-600">
            Agendamento Confirmado
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#111827]">
            Tudo certo, {appointment.customerName.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Seu horário está garantido na {settings.shopName}.
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2">
            <span className="text-xs font-semibold text-amber-800">Código</span>
            <span className="font-mono text-base font-extrabold tracking-wider text-[#111827]">
              {appointment.code}
            </span>
          </div>

          <div className="mt-6 space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F7F7F8] p-4 text-left text-sm">
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#6B7280]">Serviço(s)</span>
              <span className="text-right font-bold text-[#111827]">
                {appointment.service.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B7280]">Profissional</span>
              <span className="font-bold text-[#111827]">{appointment.barber.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B7280]">Data e Horário</span>
              <span className="font-bold text-amber-700">
                {formatDateBR(appointment.date)} às {appointment.startTime}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B7280]">Duração total</span>
              <span className="font-semibold text-[#111827]">{appointment.durationMin} min</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
              <span className="text-[#6B7280]">Total estimado</span>
              <span className="text-base font-extrabold text-[#111827]">
                {formatCurrency(appointment.priceCents)}
              </span>
            </div>
          </div>

          {settings.address && (
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#6B7280]">
              <MapPin className="h-3.5 w-3.5 text-amber-600" />
              {settings.address}
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Confirmar no WhatsApp
            </a>

            <a
              href={icsUrl}
              download={`agendamento-${appointment.code}.ics`}
              className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm font-bold text-amber-900 transition hover:bg-amber-100"
            >
              <CalendarPlus className="h-4 w-4 text-amber-700" />
              Adicionar ao Calendário (.ics)
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <Link
            href="/meus-agendamentos"
            className="flex items-center justify-center rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-bold text-[#111827] shadow-xs transition hover:border-amber-300"
          >
            Ver Meus Agendamentos
          </Link>
          <button
            type="button"
            onClick={resetBooking}
            className="flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold text-[#6B7280] transition hover:text-[#111827]"
          >
            Fazer outro agendamento
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="min-w-0 space-y-6 pb-20 lg:pb-0">
      {/* Cabeçalho com botão voltar */}
      <div className="flex items-start gap-3">
        <Link
          href="/"
          aria-label="Voltar ao início"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#111827] shadow-xs transition hover:border-amber-300 hover:bg-amber-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
            Novo Agendamento
          </h1>
          <p className="text-xs text-[#6B7280] sm:text-sm">
            Selecione os detalhes do seu agendamento
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 shadow-xs ${
            activeConflict
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                activeConflict ? "text-amber-600" : "text-red-500"
              }`}
            />
            <div className="min-w-0 flex-1 space-y-2.5">
              <p className="text-sm font-semibold leading-snug">{errorMsg}</p>

              {activeConflict && (
                <div className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs text-[#111827]">
                  <p className="font-bold">
                    {activeConflict.serviceName}{" "}
                    <span className="font-mono font-semibold text-[#6B7280]">
                      ({activeConflict.code})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[#6B7280]">
                    {formatDateBR(activeConflict.date)} às {activeConflict.startTime} · com{" "}
                    {activeConflict.barberName}
                  </p>
                </div>
              )}

              {activeConflict && (
                <Link
                  href="/meus-agendamentos"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EAB308] px-4 py-2.5 text-xs font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  Ver ou cancelar meu agendamento atual
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LAYOUT RESPONSIVO: 2 COLUNAS NO DESKTOP / 1 COLUNA NO MOBILE */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:items-start">
        {/* COLUNA PRINCIPAL: 4 CARTÕES DE SELEÇÃO EMPILHADOS */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {/* CARTÃO 1: PROFISSIONAL */}
          <div
            className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
              openSection === "barber"
                ? "border-[#EAB308] ring-2 ring-[#EAB308]/15"
                : "border-[#E5E7EB]"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleSection("barber")}
              className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                    selectedBarberId
                      ? "bg-[#EAB308] text-[#111827]"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  <UserCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    1. Profissional
                  </p>
                  <p className="truncate text-sm font-bold text-[#111827]">
                    {barberLabel || "Selecione um profissional"}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-gray-400">
                {openSection === "barber" ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>

            {openSection === "barber" && (
              <div className="border-t border-[#E5E7EB] bg-[#F7F7F8]/50 p-4 space-y-2.5">
                {/* Sem preferência */}
                <button
                  type="button"
                  onClick={() => handleSelectBarber("ANY")}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                    selectedBarberId === "ANY"
                      ? "border-[#EAB308] bg-amber-50/70 shadow-xs"
                      : "border-[#E5E7EB] bg-white hover:border-amber-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#121212] text-[#F5B800]">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#111827]">Sem preferência</p>
                      <p className="text-xs text-[#6B7280]">
                        Mostra todos os horários e escolhe o primeiro barbeiro disponível
                      </p>
                    </div>
                  </div>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selectedBarberId === "ANY"
                        ? "border-[#EAB308] bg-[#EAB308] text-[#111827]"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {selectedBarberId === "ANY" && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                </button>

                {barbers.map((barber) => {
                  const isSelected = selectedBarberId === barber.id;
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => handleSelectBarber(barber.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-[#EAB308] bg-amber-50/70 shadow-xs"
                          : "border-[#E5E7EB] bg-white hover:border-amber-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#121212] text-xs font-extrabold text-[#F5B800]">
                          {getInitials(barber.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111827]">{barber.name}</p>
                          {barber.specialty && (
                            <p className="truncate text-xs font-medium text-amber-700">
                              {barber.specialty}
                            </p>
                          )}
                          {barber.bio && (
                            <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-1">
                              {barber.bio}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-[#EAB308] bg-[#EAB308] text-[#111827]"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* CARTÃO 2: SERVIÇOS (MÚLTIPLA SELEÇÃO) */}
          <div
            className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
              openSection === "services"
                ? "border-[#EAB308] ring-2 ring-[#EAB308]/15"
                : "border-[#E5E7EB]"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleSection("services")}
              className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                    selectedServices.length > 0
                      ? "bg-[#EAB308] text-[#111827]"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  <Scissors className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    2. Serviços
                  </p>
                  <p className="truncate text-sm font-bold text-[#111827]">
                    {selectedServices.length > 0
                      ? `${selectedServices.map((s) => s.name).join(" + ")}`
                      : "Selecione os serviços"}
                  </p>
                  {selectedServices.length > 0 && (
                    <p className="text-xs font-semibold text-amber-700">
                      {formatCurrency(totalPriceCents)} · {totalDurationMin} min
                    </p>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-gray-400">
                {openSection === "services" ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>

            {openSection === "services" && (
              <div className="border-t border-[#E5E7EB] bg-[#F7F7F8]/50 p-4 space-y-2.5">
                <p className="text-xs text-[#6B7280]">
                  Você pode marcar um ou mais serviços. O tempo e o valor são somados
                  automaticamente.
                </p>

                {services.map((service) => {
                  const checked = selectedServiceIds.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => handleToggleService(service.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        checked
                          ? "border-[#EAB308] bg-amber-50/70 shadow-xs"
                          : "border-[#E5E7EB] bg-white hover:border-amber-300"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            checked
                              ? "border-[#EAB308] bg-[#EAB308] text-[#111827]"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111827]">{service.name}</p>
                          {service.description && (
                            <p className="mt-0.5 text-xs text-[#6B7280] leading-relaxed">
                              {service.description}
                            </p>
                          )}
                          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
                            <Clock className="h-3 w-3 text-amber-600" />
                            {service.durationMin} min
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200/80">
                        {formatCurrency(service.priceCents)}
                      </span>
                    </button>
                  );
                })}

                {selectedServices.length > 0 && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenSection(selectedBarberId ? "datetime" : "barber")
                      }
                      className="rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-gray-800"
                    >
                      {selectedBarberId
                        ? "Escolher data e horário →"
                        : "Escolher profissional →"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CARTÃO 3: DATA E HORÁRIO */}
          <div
            className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
              openSection === "datetime"
                ? "border-[#EAB308] ring-2 ring-[#EAB308]/15"
                : "border-[#E5E7EB]"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleSection("datetime")}
              className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                    selectedSlot
                      ? "bg-[#EAB308] text-[#111827]"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  <Calendar className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    3. Data e Horário
                  </p>
                  <p className="truncate text-sm font-bold text-[#111827]">
                    {selectedSlot
                      ? `${formatDateBR(selectedDate)} às ${selectedSlot}`
                      : "Selecione data e horário"}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-gray-400">
                {openSection === "datetime" ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>

            {openSection === "datetime" && (
              <div className="min-w-0 border-t border-[#E5E7EB] bg-[#F7F7F8]/50 p-3.5 sm:p-4 space-y-4">
                {!selectedBarberId || selectedServiceIds.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-5 text-center text-xs text-[#6B7280]">
                    Selecione primeiro o <strong className="text-[#111827]">profissional</strong> e
                    ao menos um <strong className="text-[#111827]">serviço</strong> para calcular os
                    horários livres.
                  </div>
                ) : (
                  <>
                    {/* Carrossel horizontal de datas (contido estritamente na largura do card) */}
                    <div className="w-full max-w-full overflow-x-auto pb-1 no-scrollbar">
                      <div className="flex w-max gap-2">
                        {dateOptions.map((d) => {
                          const active = selectedDate === d.dateStr;
                          return (
                            <button
                              key={d.dateStr}
                              type="button"
                              onClick={() => {
                                setSelectedDate(d.dateStr);
                                setSelectedSlot(null);
                              }}
                              className={`flex min-w-[64px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                                active
                                  ? "border-[#EAB308] bg-[#EAB308] text-[#111827] shadow-sm"
                                  : d.isShopOpen
                                    ? "border-[#E5E7EB] bg-white text-[#111827] hover:border-amber-300"
                                    : "border-gray-200 bg-gray-100 text-gray-400"
                              }`}
                            >
                              <span className="text-[11px] font-bold uppercase">{d.dayName}</span>
                              <span className="mt-0.5 text-lg font-extrabold leading-none">
                                {d.dayNum}
                              </span>
                              <span className="mt-0.5 text-[10px] opacity-75">/{d.monthNum}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Grade responsiva de horários livres (sem scroll horizontal, quebra linhas automaticamente) */}
                    <div className="w-full min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
                      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#111827]">
                          Horários em {formatDateBR(selectedDate)}
                        </span>
                        {!loadingSlots && (
                          <span className="shrink-0 text-[#6B7280]">
                            {slots.length} disponíveis
                          </span>
                        )}
                      </div>

                      {loadingSlots ? (
                        <div className="flex flex-col items-center justify-center py-8 text-[#6B7280]">
                          <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
                          <p className="mt-2 text-xs">Buscando horários livres...</p>
                        </div>
                      ) : slots.length === 0 ? (
                        <div className="py-6 text-center">
                          <p className="text-sm font-bold text-[#111827]">
                            Nenhum horário disponível nesta data
                          </p>
                          <p className="mt-1 text-xs text-[#6B7280]">
                            {closedReason || "Escolha outro dia no calendário acima."}
                          </p>
                        </div>
                      ) : (
                        <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                          {slots.map((slot) => {
                            const picked = selectedSlot === slot.time;
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                onClick={() => handleSelectSlot(slot.time)}
                                className={`flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-xl border px-1.5 py-2.5 text-sm font-bold tabular-nums transition active:scale-95 ${
                                  picked
                                    ? "border-[#EAB308] bg-[#EAB308] text-[#111827] shadow-xs"
                                    : "border-[#E5E7EB] bg-[#F7F7F8] text-[#111827] hover:border-[#EAB308] hover:bg-amber-50"
                                }`}
                              >
                                {slot.time}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* CARTÃO 4: SEUS DADOS */}
          <div
            className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
              openSection === "customer"
                ? "border-[#EAB308] ring-2 ring-[#EAB308]/15"
                : "border-[#E5E7EB]"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleSection("customer")}
              className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                    isCustomerValid
                      ? "bg-[#EAB308] text-[#111827]"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  <User className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    4. Seus dados
                  </p>
                  <p className="truncate text-sm font-bold text-[#111827]">
                    {isCustomerValid
                      ? `${customerName.trim()} · ${customerPhone}`
                      : "Informe seu nome e WhatsApp"}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-gray-400">
                {openSection === "customer" ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>

            {openSection === "customer" && (
              <div className="border-t border-[#E5E7EB] bg-[#F7F7F8]/50 p-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="bookingName"
                    className="mb-1 block text-xs font-bold text-[#111827]"
                  >
                    Seu nome *
                  </label>
                  <input
                    id="bookingName"
                    type="text"
                    required
                    minLength={2}
                    placeholder="Ex.: Carlos Eduardo"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#EAB308] focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bookingPhone"
                    className="mb-1 block text-xs font-bold text-[#111827]"
                  >
                    WhatsApp (com DDD) *
                  </label>
                  <input
                    id="bookingPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    placeholder="(11) 99999-9999"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(applyPhoneMask(e.target.value))}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#EAB308] focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bookingNotes"
                    className="mb-1 block text-xs font-bold text-[#111827]"
                  >
                    Observação (opcional)
                  </label>
                  <input
                    id="bookingNotes"
                    type="text"
                    maxLength={200}
                    placeholder="Ex.: Degradê navalhado baixo, barba desenhada..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#EAB308] focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COLUNA LATERAL (DESKTOP): RESUMO EM TEMPO REAL & BOTÃO AGENDAR */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-8">
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Resumo do Agendamento</h2>
              <p className="text-xs text-[#6B7280]">Confira os detalhes antes de confirmar</p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[#6B7280]">Profissional</span>
                <span className="text-right font-bold text-[#111827]">
                  {barberLabel || <span className="font-normal text-gray-400">Não selecionado</span>}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-[#6B7280]">Serviço(s)</span>
                <div className="text-right">
                  {selectedServices.length > 0 ? (
                    <ul className="space-y-1">
                      {selectedServices.map((s) => (
                        <li key={s.id} className="font-bold text-[#111827]">
                          {s.name}{" "}
                          <span className="font-medium text-[#6B7280]">
                            ({formatCurrency(s.priceCents)})
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="font-normal text-gray-400">Nenhum selecionado</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">Data e Horário</span>
                <span className="font-bold text-[#111827]">
                  {selectedSlot ? (
                    <span className="text-amber-700">
                      {formatDateBR(selectedDate)} às {selectedSlot}
                    </span>
                  ) : (
                    <span className="font-normal text-gray-400">Não selecionado</span>
                  )}
                </span>
              </div>

              {totalDurationMin > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#6B7280]">Duração total</span>
                  <span className="font-semibold text-[#111827]">{totalDurationMin} min</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                <span className="font-bold text-[#111827]">Total</span>
                <span className="text-xl font-black text-[#111827]">
                  {formatCurrency(totalPriceCents)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!isReadyToBook || submitting}
              onClick={handleConfirmBooking}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-extrabold transition ${
                isReadyToBook && !submitting
                  ? "bg-[#EAB308] text-[#111827] shadow-md hover:bg-[#D97706] hover:text-white active:scale-[0.99]"
                  : "cursor-not-allowed bg-gray-100 text-gray-400"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirmando...
                </>
              ) : (
                "Agendar"
              )}
            </button>

            {!isReadyToBook && (
              <p className="text-center text-xs text-[#6B7280]">
                Complete todas as etapas ao lado para liberar a confirmação.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* RODAPÉ FIXO NO MOBILE (< 1024px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7EB] bg-white/95 px-4 py-3 backdrop-blur-md pb-safe lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6B7280]">
              {selectedServices.length > 0
                ? `${selectedServices.length} serviço(s) · ${totalDurationMin} min`
                : "Selecione os detalhes"}
            </p>
            <p className="text-base font-black text-[#111827]">
              {formatCurrency(totalPriceCents)}
            </p>
          </div>

          <button
            type="button"
            disabled={!isReadyToBook || submitting}
            onClick={handleConfirmBooking}
            className={`flex-1 max-w-[220px] flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold transition ${
              isReadyToBook && !submitting
                ? "bg-[#EAB308] text-[#111827] shadow-md hover:bg-[#D97706] hover:text-white active:scale-[0.99]"
                : "cursor-not-allowed bg-gray-100 text-gray-400"
            }`}
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Agendar"}
          </button>
        </div>
      </div>
    </div>
  );
}
