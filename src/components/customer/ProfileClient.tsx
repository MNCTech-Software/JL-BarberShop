"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Mail,
  Phone,
  Save,
  Trash2,
  User,
} from "lucide-react";
import {
  applyPhoneMask,
  clearCustomerProfile,
  readCustomerProfile,
  saveCustomerProfile,
} from "@/lib/format";

export function ProfileClient() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    const existing = readCustomerProfile();
    if (existing) {
      setName(existing.name || "");
      setPhone(existing.phone ? applyPhoneMask(existing.phone) : "");
      setEmail(existing.email || "");
      if (existing.name || existing.phone) {
        setHasProfile(true);
      }
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveCustomerProfile({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
    setHasProfile(true);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  const handleClear = () => {
    if (!window.confirm("Deseja limpar seus dados salvos neste aparelho?")) return;
    clearCustomerProfile();
    setName("");
    setPhone("");
    setEmail("");
    setHasProfile(false);
    setSavedNotice(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">Meu Perfil</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Salve seus dados neste dispositivo para agendar com 1 toque e ver seus horários
          automaticamente na tela inicial.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          Dados salvos com sucesso! Seus próximos agendamentos já virão preenchidos.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="profileName"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
          >
            <User className="h-3.5 w-3.5 text-amber-600" />
            Nome completo *
          </label>
          <input
            id="profileName"
            type="text"
            required
            minLength={2}
            placeholder="Ex.: Carlos Eduardo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 transition focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
          />
        </div>

        <div>
          <label
            htmlFor="profilePhone"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
          >
            <Phone className="h-3.5 w-3.5 text-amber-600" />
            WhatsApp (com DDD) *
          </label>
          <input
            id="profilePhone"
            type="tel"
            inputMode="tel"
            required
            placeholder="(11) 99999-9999"
            value={phone}
            onChange={(e) => setPhone(applyPhoneMask(e.target.value))}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 transition focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
          />
          <p className="mt-1 text-xs text-[#6B7280]">
            Usado para carregar seus horários automaticamente na Home e em Meus Agendamentos.
          </p>
        </div>

        <div>
          <label
            htmlFor="profileEmail"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
          >
            <Mail className="h-3.5 w-3.5 text-amber-600" />
            E-mail (opcional)
          </label>
          <input
            id="profileEmail"
            type="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-sm text-[#111827] placeholder:text-gray-400 transition focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-[#EAB308] px-6 py-3 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white"
          >
            <Save className="h-4 w-4" />
            Salvar Perfil
          </button>

          {hasProfile && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpar dados
            </button>
          )}
        </div>
      </form>

      {/* Atalhos rápidos */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/agendar"
          className="flex items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition hover:border-amber-300"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <CalendarPlus className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#111827]">Novo Agendamento</p>
            <p className="text-xs text-[#6B7280]">Reserve seu próximo horário</p>
          </div>
        </Link>

        <Link
          href="/meus-agendamentos"
          className="flex items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition hover:border-amber-300"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <CalendarCheck2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#111827]">Meus Agendamentos</p>
            <p className="text-xs text-[#6B7280]">Consulte ou cancele horários</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
