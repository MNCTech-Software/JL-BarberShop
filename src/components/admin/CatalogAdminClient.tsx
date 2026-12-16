"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock,
  Crown,
  Loader2,
  Pencil,
  Plus,
  Power,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { apiFetch } from "@/lib/api-client";

interface AdminService {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
  active: boolean;
}

interface AdminPlan {
  id: string;
  name: string;
  description: string;
  benefits: string[];
  priceCents: number;
  billingCycle: "MONTHLY" | "QUARTERLY" | "YEARLY";
  highlight: boolean;
  active: boolean;
}

function parsePriceToCents(input: string): number {
  const normalized = input.replace(/[^\d.,]/g, "").replace(",", ".");
  const val = Number(normalized);
  if (Number.isNaN(val) || val < 0) return 0;
  return Math.round(val * 100);
}

export function CatalogAdminClient() {
  const [tab, setTab] = useState<"services" | "plans">("services");
  const [services, setServices] = useState<AdminService[]>([]);
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Service Form
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcName, setSvcName] = useState("");
  const [svcDesc, setSvcDesc] = useState("");
  const [svcPrice, setSvcPrice] = useState("45,00");
  const [svcDuration, setSvcDuration] = useState("30");

  // Plan Form
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState("");
  const [planDesc, setPlanDesc] = useState("");
  const [planPrice, setPlanPrice] = useState("119,90");
  const [planBenefits, setPlanBenefits] = useState("Cortes ilimitados no mês\nPrioridade na agenda");
  const [planHighlight, setPlanHighlight] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.all([
        apiFetch("/api/admin/services", { cache: "no-store" }),
        apiFetch("/api/admin/plans", { cache: "no-store" }),
      ]);
      if (sRes.ok) {
        const d = await sRes.json();
        setServices(d.services || []);
      }
      if (pRes.ok) {
        const d = await pRes.json();
        setPlans(d.plans || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setSvcName("");
    setSvcDesc("");
    setSvcPrice("45,00");
    setSvcDuration("30");
  };

  const resetPlanForm = () => {
    setEditingPlanId(null);
    setPlanName("");
    setPlanDesc("");
    setPlanPrice("119,90");
    setPlanBenefits("Cortes ilimitados no mês\nPrioridade na agenda");
    setPlanHighlight(false);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        name: svcName.trim(),
        description: svcDesc.trim() || null,
        priceCents: parsePriceToCents(svcPrice),
        durationMin: Number(svcDuration) || 30,
      };
      const url = editingServiceId
        ? `/api/admin/services/${editingServiceId}`
        : "/api/admin/services";
      const method = editingServiceId ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erro ao salvar serviço.");
        return;
      }
      resetServiceForm();
      setFeedback(editingServiceId ? "Serviço atualizado!" : "Serviço criado!");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleService = async (svc: AdminService) => {
    await apiFetch(`/api/admin/services/${svc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !svc.active }),
    });
    await loadAll();
  };

  const handleDeleteService = async (svc: AdminService) => {
    if (!window.confirm(`Excluir ou desativar o serviço "${svc.name}"?`)) return;
    const res = await apiFetch(`/api/admin/services/${svc.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.message) setFeedback(data.message);
    await loadAll();
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const benefitsList = planBenefits
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: planName.trim(),
        description: planDesc.trim(),
        benefits: benefitsList,
        priceCents: parsePriceToCents(planPrice),
        billingCycle: "MONTHLY",
        highlight: planHighlight,
      };

      const url = editingPlanId ? `/api/admin/plans/${editingPlanId}` : "/api/admin/plans";
      const method = editingPlanId ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erro ao salvar plano.");
        return;
      }
      resetPlanForm();
      setFeedback(editingPlanId ? "Plano atualizado!" : "Plano criado!");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePlan = async (plan: AdminPlan) => {
    await apiFetch(`/api/admin/plans/${plan.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !plan.active }),
    });
    await loadAll();
  };

  const handleDeletePlan = async (plan: AdminPlan) => {
    if (!window.confirm(`Excluir o plano "${plan.name}"?`)) return;
    await apiFetch(`/api/admin/plans/${plan.id}`, { method: "DELETE" });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => {
            setTab("services");
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
            tab === "services"
              ? "bg-[#EAB308] text-[#111827] shadow-xs"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          <Scissors className="h-3.5 w-3.5" />
          Serviços ({services.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("plans");
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
            tab === "plans"
              ? "bg-[#EAB308] text-[#111827] shadow-xs"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          <Crown className="h-3.5 w-3.5" />
          Planos ({plans.length})
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
          {feedback}
        </div>
      )}

      {tab === "services" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveService}
            className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h1 className="text-base font-extrabold text-[#111827]">
                {editingServiceId ? "Editar Serviço" : "Novo Serviço"}
              </h1>
              {editingServiceId && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="text-xs font-bold text-[#6B7280] hover:text-[#111827]"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-bold text-[#111827]">Nome *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Corte Degradê"
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">Preço (R$) *</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="45,00"
                  value={svcPrice}
                  onChange={(e) => setSvcPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Duração (min) *
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  step={5}
                  required
                  value={svcDuration}
                  onChange={(e) => setSvcDuration(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">Descrição</label>
                <input
                  type="text"
                  placeholder="Detalhes curtos..."
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-2.5 text-xs font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : editingServiceId ? (
                <Check className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingServiceId ? "Salvar Alterações" : "Adicionar Serviço"}
            </button>
          </form>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-[#EAB308]" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className={`rounded-2xl border bg-white p-4 shadow-sm space-y-3 ${
                    svc.active ? "border-[#E5E7EB]" : "border-gray-200 bg-gray-50 opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-[#111827]">{svc.name}</h2>
                      {svc.description && (
                        <p className="mt-0.5 text-xs text-[#6B7280]">{svc.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200/80">
                      {formatCurrency(svc.priceCents)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                      {svc.durationMin} min · {svc.active ? "Ativo" : "Inativo"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingServiceId(svc.id);
                          setSvcName(svc.name);
                          setSvcDesc(svc.description || "");
                          setSvcPrice((svc.priceCents / 100).toFixed(2).replace(".", ","));
                          setSvcDuration(String(svc.durationMin));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleService(svc)}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                        title={svc.active ? "Desativar" : "Ativar"}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(svc)}
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleSavePlan}
            className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h1 className="text-base font-extrabold text-[#111827]">
                {editingPlanId ? "Editar Plano Mensal" : "Novo Plano Mensal"}
              </h1>
              {editingPlanId && (
                <button
                  type="button"
                  onClick={resetPlanForm}
                  className="text-xs font-bold text-[#6B7280] hover:text-[#111827]"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Nome do Plano *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Plano Corte Ilimitado"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Mensalidade (R$) *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="119,90"
                  value={planPrice}
                  onChange={(e) => setPlanPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Descrição curta *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Resumo do que o cliente ganha com esse plano..."
                  value={planDesc}
                  onChange={(e) => setPlanDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#111827]">
                  Benefícios (um por linha) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={planBenefits}
                  onChange={(e) => setPlanBenefits(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-3 py-2.5 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-2.5">
                <input
                  id="planHighlight"
                  type="checkbox"
                  checked={planHighlight}
                  onChange={(e) => setPlanHighlight(e.target.checked)}
                  className="h-4 w-4 accent-[#EAB308]"
                />
                <label htmlFor="planHighlight" className="text-xs font-semibold text-[#111827]">
                  Destacar como &ldquo;Mais Popular&rdquo; na vitrine
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EAB308] px-5 py-2.5 text-xs font-extrabold text-[#111827] shadow-xs transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editingPlanId ? "Salvar Plano" : "Criar Plano"}
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm space-y-3 ${
                  plan.active
                    ? plan.highlight
                      ? "border-[#EAB308] ring-1 ring-[#EAB308]/25"
                      : "border-[#E5E7EB]"
                    : "border-gray-200 bg-gray-50 opacity-65"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-extrabold text-[#111827]">{plan.name}</h2>
                      {plan.highlight && <Sparkles className="h-3.5 w-3.5 text-amber-600" />}
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B7280]">{plan.description}</p>
                  </div>
                  <span className="shrink-0 font-extrabold text-amber-700">
                    {formatCurrency(plan.priceCents)}/mês
                  </span>
                </div>

                <ul className="space-y-1 text-xs text-[#111827]">
                  {plan.benefits.map((b, i) => (
                    <li key={i}>• {b}</li>
                  ))}
                </ul>

                <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                  <span className="text-xs text-[#6B7280]">
                    {plan.active ? "Visível no app" : "Oculto"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlanId(plan.id);
                        setPlanName(plan.name);
                        setPlanDesc(plan.description);
                        setPlanPrice((plan.priceCents / 100).toFixed(2).replace(".", ","));
                        setPlanBenefits(plan.benefits.join("\n"));
                        setPlanHighlight(plan.highlight);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                      title="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePlan(plan)}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F8] p-1.5 text-[#6B7280] hover:border-amber-300 hover:text-[#111827]"
                      title={plan.active ? "Desativar" : "Ativar"}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan)}
                      className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      title="Excluir"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
