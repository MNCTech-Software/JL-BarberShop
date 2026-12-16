"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, Calendar, Clock, Loader2, Plus, Trash2, Users } from "lucide-react";
import { formatDateBR, getShopNowParts } from "@/lib/format";
import { apiFetch } from "@/lib/api-client";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";

interface TimeBlockItem {
  id: string;
  barberId: string | null;
  barber: { id: string; name: string } | null;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  reason: string;
}

interface BarberOption {
  id: string;
  name: string;
}

const REASON_PRESETS = ["Almoço", "Folga", "Feriado", "Compromisso externo"];

export function TimeBlocksClient({ initialDate }: { initialDate: string }) {
  const [blocks, setBlocks] = useState<TimeBlockItem[]>([]);
  const [barbers, setBarbers] = useState<BarberOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [barberId, setBarberId] = useState<string>("ALL");
  const [date, setDate] = useState<string>(() =>
    IS_STATIC_PREVIEW ? getShopNowParts().dateStr : initialDate
  );
  const [allDay, setAllDay] = useState<boolean>(false);
  const [startTime, setStartTime] = useState<string>("12:00");
  const [endTime, setEndTime] = useState<string>("13:00");
  const [reason, setReason] = useState<string>("Almoço");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/blocks", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setBlocks(data.blocks || []);
        setBarbers(data.barbers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await apiFetch("/api/admin/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: barberId === "ALL" ? null : barberId,
          date,
          allDay,
          startTime: allDay ? "00:00" : startTime,
          endTime: allDay ? "23:59" : endTime,
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível salvar o bloqueio.");
        return;
      }
      await loadData();
    } catch {
      setErrorMsg("Erro de conexão ao criar bloqueio.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remover este bloqueio de horário?")) return;
    await apiFetch(`/api/admin/blocks/${id}`, { method: "DELETE" });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Ban className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#111827]">Bloquear Horários</h1>
            <p className="text-xs text-[#6B7280]">
              Horários bloqueados desaparecem automaticamente da agenda pública dos clientes.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#111827]">Aplicar para</label>
            <select
              value={barberId}
              onChange={(e) => setBarberId(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Toda a Barbearia (ex.: Feriado)</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#111827]">Data</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex items-center gap-3">
            <input
              id="allDay"
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-4 w-4 rounded accent-[#EAB308]"
            />
            <label htmlFor="allDay" className="text-xs font-semibold text-[#111827]">
              Bloquear o dia inteiro (folga ou feriado)
            </label>
          </div>

          {!allDay && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#111827]">Início</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#111827]">Fim</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-bold text-[#111827]">Motivo</label>
            <div className="flex flex-wrap gap-1.5">
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    reason === preset
                      ? "bg-[#EAB308] text-[#111827]"
                      : "border border-[#E5E7EB] bg-[#F7F7F8] text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              minLength={2}
              placeholder="Ex.: Almoço, Folga, Feriado Municipal..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-3 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Adicionar Bloqueio
            </button>
          </div>
        </form>
      </div>

      {/* Lista de bloqueios */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#111827]">
          Bloqueios ativos ({blocks.length})
        </h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-[#EAB308]" />
          </div>
        ) : blocks.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#6B7280] shadow-sm">
            Nenhum bloqueio futuro cadastrado.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {blocks.map((b) => (
              <div
                key={b.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <p className="font-bold text-[#111827]">{b.reason}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                      <Calendar className="h-3.5 w-3.5 text-amber-600" />
                      {formatDateBR(b.date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                      {b.allDay ? "Dia inteiro" : `${b.startTime} – ${b.endTime}`}
                    </span>
                  </div>
                  <p className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                    <Users className="h-3 w-3" />
                    {b.barber ? b.barber.name : "Toda a Barbearia"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(b.id)}
                  title="Remover bloqueio"
                  className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
