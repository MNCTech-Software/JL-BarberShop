"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  Clock,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  User,
  XCircle,
} from "lucide-react";
import {
  APPOINTMENT_STATUS_LABELS,
  applyPhoneMask,
  formatCurrency,
  formatDateBR,
  readCustomerProfile,
} from "@/lib/format";
import { apiFetch } from "@/lib/api-client";

interface CustomerAppointment {
  id: string;
  code: string;
  customerName: string;
  date: string;
  startTime: string;
  endTime: string;
  priceCents: number;
  durationMin: number;
  status: string;
  canCancel: boolean;
  cancelMinHours: number;
  icsUrl: string;
  whatsappUrl: string;
  barber: { id: string; name: string };
  service: { id: string; name: string };
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "COMPLETED":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "CANCELLED":
      return "border-gray-200 bg-gray-100 text-gray-500";
    case "NO_SHOW":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-gray-200 bg-gray-50 text-gray-700";
  }
}

export function MyBookingsClient() {
  const [phone, setPhone] = useState("");
  const [searchedPhone, setSearchedPhone] = useState("");
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [upcoming, setUpcoming] = useState<CustomerAppointment[]>([]);
  const [history, setHistory] = useState<CustomerAppointment[]>([]);
  const [cancelMinHours, setCancelMinHours] = useState<number>(2);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const performLookup = useCallback(async (targetPhone: string) => {
    if (targetPhone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Digite seu WhatsApp completo com DDD.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch(
        `/api/appointments/mine?phone=${encodeURIComponent(targetPhone)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Erro ao consultar agendamentos.");
        return;
      }
      setUpcoming(data.upcoming || []);
      setHistory(data.history || []);
      setCancelMinHours(data.cancelMinHours ?? 2);
      setSearchedPhone(targetPhone);
      setHasSearched(true);
    } catch {
      setErrorMsg("Não foi possível conectar ao servidor.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = readCustomerProfile();
    if (saved?.phone && saved.phone.replace(/\D/g, "").length >= 10) {
      const masked = applyPhoneMask(saved.phone);
      setPhone(masked);
      performLookup(masked);
    }
  }, [performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(phone);
  };

  const handleCancel = async (appt: CustomerAppointment) => {
    const ok = window.confirm(
      `Deseja realmente cancelar seu horário de ${appt.service.name} em ${formatDateBR(appt.date)} às ${appt.startTime}?`
    );
    if (!ok) return;

    setCancellingId(appt.id);
    setErrorMsg(null);
    try {
      const res = await apiFetch(`/api/appointments/${appt.id}/cancel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: searchedPhone || phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível cancelar o agendamento.");
        return;
      }
      await performLookup(searchedPhone || phone);
    } catch {
      setErrorMsg("Erro de conexão ao cancelar.");
    } finally {
      setCancellingId(null);
    }
  };

  const list = tab === "upcoming" ? upcoming : history;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            Meus Agendamentos
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Consulte seus horários futuros ou histórico pelo WhatsApp (cancelamento até{" "}
            {cancelMinHours}h antes).
          </p>
        </div>

        <Link
          href="/agendar"
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#EAB308] px-4 py-2.5 text-xs font-extrabold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white"
        >
          <Plus className="h-4 w-4" />
          Novo Agendamento
        </Link>
      </div>

      {/* Caixa de busca por WhatsApp */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-sm"
      >
        <input
          type="tel"
          inputMode="tel"
          placeholder="(11) 99999-9999"
          value={phone}
          onChange={(e) => setPhone(applyPhoneMask(e.target.value))}
          className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-2.5 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#EAB308] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-4 py-2.5 text-sm font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span className="hidden sm:inline">Buscar</span>
        </button>
      </form>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {hasSearched && (
        <>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setTab("upcoming")}
              className={`rounded-xl py-2.5 text-xs font-bold transition ${
                tab === "upcoming"
                  ? "bg-[#EAB308] text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              Próximos ({upcoming.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`rounded-xl py-2.5 text-xs font-bold transition ${
                tab === "history"
                  ? "bg-[#EAB308] text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              Histórico ({history.length})
            </button>
          </div>

          {list.length === 0 ? (
            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center shadow-sm">
              <p className="text-sm font-bold text-[#111827]">
                {tab === "upcoming"
                  ? "Você não possui horários futuros agendados."
                  : "Nenhum histórico encontrado para este número."}
              </p>
              <Link
                href="/agendar"
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#EAB308] px-5 py-2.5 text-xs font-extrabold text-[#111827] transition hover:bg-[#D97706] hover:text-white"
              >
                Agendar novo horário
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {list.map((appt) => (
                <article
                  key={appt.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-[#6B7280]">
                        {appt.code}
                      </span>
                      <h2 className="text-base font-extrabold text-[#111827]">
                        {appt.service.name}
                      </h2>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(
                        appt.status
                      )}`}
                    >
                      {APPOINTMENT_STATUS_LABELS[appt.status] || appt.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-[#6B7280] sm:grid-cols-4">
                    <div className="flex items-center gap-1.5 font-semibold text-[#111827]">
                      <Calendar className="h-3.5 w-3.5 text-amber-600" />
                      {formatDateBR(appt.date)}
                    </div>
                    <div className="flex items-center gap-1.5 font-semibold text-[#111827]">
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                      {appt.startTime} – {appt.endTime}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-amber-600" />
                      {appt.barber.name}
                    </div>
                    <div className="font-extrabold text-[#111827]">
                      {formatCurrency(appt.priceCents)}
                    </div>
                  </div>

                  {appt.status === "CONFIRMED" && tab === "upcoming" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3.5">
                      <a
                        href={appt.icsUrl}
                        download={`agendamento-${appt.code}.ics`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2 text-xs font-bold text-[#111827] hover:border-amber-300 hover:bg-amber-50"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-amber-600" />
                        Calendário
                      </a>
                      <a
                        href={appt.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                      {appt.canCancel ? (
                        <button
                          type="button"
                          disabled={cancellingId === appt.id}
                          onClick={() => handleCancel(appt)}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
                        >
                          {cancellingId === appt.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          Cancelar
                        </button>
                      ) : (
                        <span className="ml-auto text-[11px] font-medium text-[#6B7280]">
                          Cancelamento exige {appt.cancelMinHours}h de antecedência
                        </span>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
