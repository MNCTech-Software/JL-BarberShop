"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  CheckCheck,
  Clock,
  DollarSign,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  TrendingUp,
  User,
} from "lucide-react";
import {
  addDaysToDateStr,
  APPOINTMENT_STATUS_LABELS,
  formatCurrency,
  formatDateBR,
  formatPhoneBR,
  getShopNowParts,
} from "@/lib/format";
import { apiFetch } from "@/lib/api-client";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";

interface DashboardAppointment {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  date: string;
  startTime: string;
  endTime: string;
  priceCents: number;
  durationMin: number;
  status: string;
  notes: string | null;
  isReadByAdmin: boolean;
  barber: { id: string; name: string };
  service: { id: string; name: string };
  chatUrl: string;
  reminderUrl: string;
}

interface UnreadPreview {
  id: string;
  code: string;
  customerName: string;
  date: string;
  startTime: string;
  barber: { name: string };
  service: { name: string };
}

interface DashboardData {
  date: string;
  month: string;
  today: string;
  shopName: string;
  barbers: Array<{ id: string; name: string; active: boolean }>;
  appointments: DashboardAppointment[];
  summary: {
    dayTotalCount: number;
    dayCompletedCents: number;
    dayExpectedCents: number;
    monthCompletedCents: number;
    monthExpectedCents: number;
    monthTotalCount: number;
    statusCounts: {
      CONFIRMED: number;
      COMPLETED: number;
      CANCELLED: number;
      NO_SHOW: number;
    };
  };
  unreadCount: number;
  unreadAppointments: UnreadPreview[];
}

const STATUS_OPTIONS = ["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const;

function statusColor(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "COMPLETED":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "CANCELLED":
      return "border-gray-200 bg-gray-100 text-gray-500";
    case "NO_SHOW":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-gray-200 bg-gray-50 text-gray-700";
  }
}

export function AdminDashboardClient({ initialDate }: { initialDate: string }) {
  const [date, setDate] = useState(() =>
    IS_STATIC_PREVIEW ? getShopNowParts().dateStr : initialDate
  );
  const [barberId, setBarberId] = useState("ALL");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState(false);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams({ date, barberId });
        const res = await apiFetch(`/api/admin/dashboard?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [date, barberId]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadDashboard(true);
    }, 30000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const res = await apiFetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, isReadByAdmin: true }),
      });
      if (res.ok) {
        await loadDashboard(true);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingRead(true);
    try {
      const res = await apiFetch("/api/admin/appointments/mark-read", { method: "POST" });
      if (res.ok) {
        await loadDashboard(true);
      }
    } finally {
      setMarkingRead(false);
    }
  };

  const today = data?.today || initialDate;
  const yesterday = addDaysToDateStr(today, -1);
  const tomorrow = addDaysToDateStr(today, 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
          Dashboard & Agenda
        </h1>
        <p className="text-sm text-[#6B7280]">
          Acompanhe os atendimentos do dia e o faturamento em tempo real.
        </p>
      </div>

      {/* Banner de Novos Agendamentos */}
      {data && data.unreadCount > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB308] text-[#111827]">
                <Bell className="h-5 w-5" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#111827] px-1 text-[10px] font-black text-white">
                  {data.unreadCount}
                </span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#111827]">
                  {data.unreadCount === 1
                    ? "1 novo agendamento recebido"
                    : `${data.unreadCount} novos agendamentos recebidos`}
                </p>
                <p className="text-xs text-amber-900/80">
                  {data.unreadAppointments
                    .slice(0, 2)
                    .map((a) => `${a.customerName} (${formatDateBR(a.date)} ${a.startTime})`)
                    .join(" · ")}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={markingRead}
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-gray-800 disabled:opacity-60"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Marcar como vistos
            </button>
          </div>
        </div>
      )}

      {/* KPIs Financeiros e Operacionais */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Dia (Concluído)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-black text-emerald-600">
            {formatCurrency(data?.summary.dayCompletedCents ?? 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">
            Previsto: {formatCurrency(data?.summary.dayExpectedCents ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Mês (Concluído)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-black text-[#111827]">
            {formatCurrency(data?.summary.monthCompletedCents ?? 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">
            Previsto: {formatCurrency(data?.summary.monthExpectedCents ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Agenda do Dia</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-black text-[#111827]">
            {data?.summary.dayTotalCount ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">
            {data?.summary.statusCounts.CONFIRMED ?? 0} conf. ·{" "}
            {data?.summary.statusCounts.COMPLETED ?? 0} concl.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Cancel. / Faltas</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-black text-[#111827]">
            {(data?.summary.statusCounts.CANCELLED ?? 0) +
              (data?.summary.statusCounts.NO_SHOW ?? 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">
            {data?.summary.statusCounts.CANCELLED ?? 0} canc. ·{" "}
            {data?.summary.statusCounts.NO_SHOW ?? 0} faltas
          </p>
        </div>
      </div>

      {/* Filtros de Data e Barbeiro */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "Ontem", val: yesterday },
              { label: "Hoje", val: today },
              { label: "Amanhã", val: tomorrow },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setDate(item.val)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  date === item.val
                    ? "bg-[#EAB308] text-[#111827] shadow-xs"
                    : "border border-[#E5E7EB] bg-[#F7F7F8] text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                }`}
              >
                {item.label}
              </button>
            ))}

            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-1.5 text-xs font-semibold text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={barberId}
              onChange={(e) => setBarberId(e.target.value)}
              className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-1.5 text-xs font-semibold text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Todos os barbeiros</option>
              {data?.barbers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => loadDashboard()}
              title="Atualizar agenda"
              className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] p-2 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Lista Cronológica */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#111827]">
            Agenda de {formatDateBR(date)}
          </h2>
          <span className="text-xs font-medium text-[#6B7280]">
            {data?.appointments.length ?? 0} agendamentos
          </span>
        </div>

        {loading && !data ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
          </div>
        ) : !data || data.appointments.length === 0 ? (
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-bold text-[#111827]">
              Nenhum agendamento para {formatDateBR(date)}.
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Novos agendamentos feitos pelos clientes aparecerão aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.appointments.map((appt) => (
              <article
                key={appt.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                  !appt.isReadByAdmin
                    ? "border-[#EAB308] ring-2 ring-[#EAB308]/15"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center">
                      <span className="text-base font-black text-[#111827]">
                        {appt.startTime}
                      </span>
                      <span className="text-[10px] font-semibold text-amber-800">
                        {appt.endTime}
                      </span>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#111827]">
                          {appt.customerName}
                        </h3>
                        {!appt.isReadByAdmin && (
                          <span className="rounded-full bg-[#EAB308] px-2 py-0.5 text-[10px] font-black uppercase text-[#111827]">
                            Novo
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-[#6B7280]">{appt.code}</span>
                      </div>

                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        <span className="font-bold text-[#111827]">{appt.service.name}</span> ·{" "}
                        <span className="font-semibold text-[#111827]">
                          {formatCurrency(appt.priceCents)}
                        </span>{" "}
                        ({appt.durationMin} min)
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#6B7280]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                          <User className="h-3 w-3 text-amber-600" />
                          {appt.barber.name}
                        </span>
                        <span>{formatPhoneBR(appt.customerPhone)}</span>
                      </div>

                      {appt.notes && (
                        <p className="mt-2 rounded-lg bg-[#F7F7F8] px-2.5 py-1.5 text-[11px] text-[#6B7280] border border-[#E5E7EB]">
                          Obs: {appt.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Status + WhatsApp */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Alterar status de ${appt.customerName}`}
                      value={appt.status}
                      disabled={updatingId === appt.id}
                      onChange={(e) => handleStatusChange(appt.id, e.target.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none ${statusColor(
                        appt.status
                      )}`}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st} className="bg-white text-[#111827]">
                          {APPOINTMENT_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    <a
                      href={appt.chatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    <a
                      href={appt.reminderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Enviar lembrete formatado pelo WhatsApp"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Lembrete
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
