"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Power,
  Save,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import { DAY_NAMES_FULL } from "@/lib/format";
import { apiFetch } from "@/lib/api-client";

interface AdminBarber {
  id: string;
  name: string;
  specialty: string | null;
  bio: string | null;
  phone: string | null;
  active: boolean;
}

interface DayHour {
  dayOfWeek: number;
  isOpen: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

interface ShopSettingsForm {
  shopName: string;
  whatsappNumber: string;
  address: string;
  cancelMinHours: number;
  slotIntervalMin: number;
  bookingHorizonDays: number;
}

export function TeamScheduleClient() {
  const [barbers, setBarbers] = useState<AdminBarber[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Barber Form
  const [editingBarberId, setEditingBarberId] = useState<string | null>(null);
  const [barberName, setBarberName] = useState("");
  const [barberSpecialty, setBarberSpecialty] = useState("");
  const [barberBio, setBarberBio] = useState("");
  const [barberPhone, setBarberPhone] = useState("");
  const [savingBarber, setSavingBarber] = useState(false);

  // Schedule & Settings
  const [scopeKey, setScopeKey] = useState<string>("SHOP");
  const [days, setDays] = useState<DayHour[]>([]);
  const [settings, setSettings] = useState<ShopSettingsForm>({
    shopName: "João Barbershop",
    whatsappNumber: "5511999999999",
    address: "",
    cancelMinHours: 2,
    slotIntervalMin: 15,
    bookingHorizonDays: 30,
  });
  const [savingSchedule, setSavingSchedule] = useState(false);

  const loadBarbers = useCallback(async () => {
    const res = await apiFetch("/api/admin/barbers", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setBarbers(data.barbers || []);
    }
  }, []);

  const loadSchedule = useCallback(async (targetScope: string) => {
    const res = await apiFetch(`/api/admin/schedule?scopeKey=${encodeURIComponent(targetScope)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setDays(data.days || []);
      if (data.settings) {
        setSettings({
          shopName: data.settings.shopName || "João Barbershop",
          whatsappNumber: data.settings.whatsappNumber || "",
          address: data.settings.address || "",
          cancelMinHours: data.settings.cancelMinHours ?? 2,
          slotIntervalMin: data.settings.slotIntervalMin ?? 15,
          bookingHorizonDays: data.settings.bookingHorizonDays ?? 30,
        });
      }
    }
  }, []);

  useEffect(() => {
    Promise.all([loadBarbers(), loadSchedule("SHOP")]).finally(() => setLoading(false));
  }, [loadBarbers, loadSchedule]);

  const handleScopeChange = async (nextScope: string) => {
    setScopeKey(nextScope);
    await loadSchedule(nextScope);
  };

  const resetBarberForm = () => {
    setEditingBarberId(null);
    setBarberName("");
    setBarberSpecialty("");
    setBarberBio("");
    setBarberPhone("");
  };

  const handleSaveBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBarber(true);
    setFeedback(null);
    try {
      const payload = {
        name: barberName.trim(),
        specialty: barberSpecialty.trim() || null,
        bio: barberBio.trim() || null,
        phone: barberPhone.trim() || null,
      };
      const url = editingBarberId
        ? `/api/admin/barbers/${editingBarberId}`
        : "/api/admin/barbers";
      const method = editingBarberId ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erro ao salvar barbeiro.");
        return;
      }
      resetBarberForm();
      setFeedback(editingBarberId ? "Barbeiro atualizado!" : "Barbeiro cadastrado!");
      await loadBarbers();
    } finally {
      setSavingBarber(false);
    }
  };

  const handleToggleBarber = async (b: AdminBarber) => {
    await apiFetch(`/api/admin/barbers/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !b.active }),
    });
    await loadBarbers();
  };

  const handleDeleteBarber = async (b: AdminBarber) => {
    if (!window.confirm(`Remover ou desativar o barbeiro "${b.name}"?`)) return;
    const res = await apiFetch(`/api/admin/barbers/${b.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.message) setFeedback(data.message);
    await loadBarbers();
  };

  const updateDay = (dayOfWeek: number, patch: Partial<DayHour>) => {
    setDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d))
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    setFeedback(null);

    try {
      const res = await apiFetch("/api/admin/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scopeKey,
          days: days.map((d) => ({
            dayOfWeek: d.dayOfWeek,
            isOpen: d.isOpen,
            startTime: d.startTime,
            endTime: d.endTime,
            breakStart: d.breakStart || null,
            breakEnd: d.breakEnd || null,
          })),
          ...(scopeKey === "SHOP"
            ? {
                settings: {
                  shopName: settings.shopName,
                  whatsappNumber: settings.whatsappNumber,
                  address: settings.address || null,
                  cancelMinHours: Number(settings.cancelMinHours),
                  slotIntervalMin: Number(settings.slotIntervalMin),
                  bookingHorizonDays: Number(settings.bookingHorizonDays),
                },
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erro ao salvar expediente.");
        return;
      }
      setFeedback("Expediente e configurações salvos com sucesso!");
    } finally {
      setSavingSchedule(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
          {feedback}
        </div>
      )}

      {/* 1. GESTÃO DE BARBEIROS */}
      <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[#111827]">Equipe de Barbeiros</h1>
              <p className="text-xs text-[#6B7280]">
                Cadastre e gerencie os profissionais disponíveis no agendamento.
              </p>
            </div>
          </div>
          {editingBarberId && (
            <button
              type="button"
              onClick={resetBarberForm}
              className="text-xs font-bold text-[#6B7280] hover:text-[#111827]"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBarber} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Nome *</label>
            <input
              type="text"
              required
              placeholder="Ex.: Lucas Mendes"
              value={barberName}
              onChange={(e) => setBarberName(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Especialidade</label>
            <input
              type="text"
              placeholder="Ex.: Degradê & Navalhado"
              value={barberSpecialty}
              onChange={(e) => setBarberSpecialty(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">WhatsApp</label>
            <input
              type="tel"
              placeholder="5511999999999"
              value={barberPhone}
              onChange={(e) => setBarberPhone(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Bio curta</label>
            <input
              type="text"
              placeholder="Breve apresentação..."
              value={barberBio}
              onChange={(e) => setBarberBio(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingBarber}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-2.5 text-xs font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
            >
              {savingBarber ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : editingBarberId ? (
                <Check className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingBarberId ? "Salvar Barbeiro" : "Adicionar Barbeiro"}
            </button>
          </div>
        </form>

        <div className="grid gap-3 sm:grid-cols-2">
          {barbers.map((b) => (
            <div
              key={b.id}
              className={`flex items-start justify-between gap-3 rounded-2xl border p-4 ${
                b.active
                  ? "border-[#E5E7EB] bg-[#F7F7F8]/60"
                  : "border-gray-200 bg-gray-100/70 opacity-65"
              }`}
            >
              <div className="min-w-0">
                <p className="font-extrabold text-[#111827]">{b.name}</p>
                {b.specialty && (
                  <p className="text-xs font-semibold text-amber-700">{b.specialty}</p>
                )}
                {b.bio && <p className="mt-1 text-xs text-[#6B7280] line-clamp-2">{b.bio}</p>}
                <p className="mt-1 text-[11px] font-medium text-[#6B7280]">
                  Status: {b.active ? "Ativo na agenda" : "Inativo"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBarberId(b.id);
                    setBarberName(b.name);
                    setBarberSpecialty(b.specialty || "");
                    setBarberBio(b.bio || "");
                    setBarberPhone(b.phone || "");
                  }}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                  title="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleBarber(b)}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                  title={b.active ? "Desativar" : "Ativar"}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteBarber(b)}
                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                  title="Excluir"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. EXPEDIENTE E CONFIGURAÇÕES DA BARBEARIA */}
      <form
        onSubmit={handleSaveSchedule}
        className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Horário de Funcionamento
              </h2>
              <p className="text-xs text-[#6B7280]">
                Defina o expediente padrão da barbearia ou personalize por barbeiro.
              </p>
            </div>
          </div>

          <select
            value={scopeKey}
            onChange={(e) => handleScopeChange(e.target.value)}
            className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2 text-xs font-bold text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
          >
            <option value="SHOP">Padrão da Barbearia</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                Expediente: {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          {days.map((day) => (
            <div
              key={day.dayOfWeek}
              className="grid items-center gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F7F7F8]/60 p-3 sm:grid-cols-12"
            >
              <label className="flex items-center gap-2.5 sm:col-span-3">
                <input
                  type="checkbox"
                  checked={day.isOpen}
                  onChange={(e) => updateDay(day.dayOfWeek, { isOpen: e.target.checked })}
                  className="h-4 w-4 accent-[#EAB308]"
                />
                <span
                  className={`text-xs font-bold ${
                    day.isOpen ? "text-[#111827]" : "text-gray-400"
                  }`}
                >
                  {DAY_NAMES_FULL[day.dayOfWeek]}
                </span>
              </label>

              {day.isOpen ? (
                <div className="grid grid-cols-2 gap-2 sm:col-span-9 sm:grid-cols-4">
                  <div>
                    <span className="block text-[10px] font-semibold text-[#6B7280]">Abre</span>
                    <input
                      type="time"
                      value={day.startTime}
                      onChange={(e) => updateDay(day.dayOfWeek, { startTime: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 py-1.5 text-xs text-[#111827]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-[#6B7280]">Fecha</span>
                    <input
                      type="time"
                      value={day.endTime}
                      onChange={(e) => updateDay(day.dayOfWeek, { endTime: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 py-1.5 text-xs text-[#111827]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-[#6B7280]">
                      Pausa início
                    </span>
                    <input
                      type="time"
                      value={day.breakStart || ""}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, { breakStart: e.target.value || null })
                      }
                      className="mt-0.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 py-1.5 text-xs text-[#111827]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-[#6B7280]">
                      Pausa fim
                    </span>
                    <input
                      type="time"
                      value={day.breakEnd || ""}
                      onChange={(e) =>
                        updateDay(day.dayOfWeek, { breakEnd: e.target.value || null })
                      }
                      className="mt-0.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 py-1.5 text-xs text-[#111827]"
                    />
                  </div>
                </div>
              ) : (
                <div className="sm:col-span-9 text-xs text-[#6B7280]">Fechado neste dia</div>
              )}
            </div>
          ))}
        </div>

        {/* Configurações gerais da barbearia */}
        {scopeKey === "SHOP" && (
          <div className="space-y-4 border-t border-[#E5E7EB] pt-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
              <Settings className="h-4 w-4 text-amber-600" />
              Configurações Gerais da Barbearia
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Nome da Barbearia
                </label>
                <input
                  type="text"
                  required
                  value={settings.shopName}
                  onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  WhatsApp da Barbearia (com DDI/DDD)
                </label>
                <input
                  type="tel"
                  required
                  placeholder="5511999999999"
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#111827]">Endereço</label>
                <input
                  type="text"
                  placeholder="Rua, número, bairro, cidade"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Intervalo da grade de horários (min)
                </label>
                <select
                  value={settings.slotIntervalMin}
                  onChange={(e) =>
                    setSettings({ ...settings, slotIntervalMin: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                >
                  <option value={15}>15 minutos (Recomendado)</option>
                  <option value={20}>20 minutos</option>
                  <option value={30}>30 minutos</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Antecedência mínima p/ cancelamento (horas)
                </label>
                <input
                  type="number"
                  min={0}
                  max={72}
                  value={settings.cancelMinHours}
                  onChange={(e) =>
                    setSettings({ ...settings, cancelMinHours: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={savingSchedule}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#EAB308] px-6 py-3 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
        >
          {savingSchedule ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Salvar Expediente e Configurações
        </button>
      </form>
    </div>
  );
}
