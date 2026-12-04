"use client";

import { Check, Crown, MessageCircle, Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { buildPlanWhatsAppUrl } from "@/lib/whatsapp";

export interface PublicPlan {
  id: string;
  name: string;
  description: string;
  benefits: string[];
  priceCents: number;
  billingCycle: string;
  highlight: boolean;
}

interface PlansClientProps {
  shopName: string;
  shopWhatsapp: string;
  plans: PublicPlan[];
}

const CYCLE_LABEL: Record<string, string> = {
  MONTHLY: "/mês",
  QUARTERLY: "/trimestre",
  YEARLY: "/ano",
};

export function PlansClient({ shopName, shopWhatsapp, plans }: PlansClientProps) {
  return (
    <div className="space-y-6">
      {/* Header do Clube */}
      <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-[#FFFBEB] to-white p-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAB308] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#111827]">
          <Crown className="h-3.5 w-3.5" />
          Clube de Assinatura
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111827]">
          Planos Mensais {shopName}
        </h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#6B7280]">
          Mantenha seu visual sempre impecável pagando um valor fixo mensal. Escolha seu plano e
          ative agora mesmo pelo WhatsApp sem burocracia.
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280] shadow-sm">
          Nenhum plano disponível no momento.
        </div>
      ) : (
        <div
          className={`grid gap-5 ${
            plans.length >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          {plans.map((plan) => {
            const waUrl = buildPlanWhatsAppUrl({
              shopWhatsapp,
              shopName,
              planName: plan.name,
              priceCents: plan.priceCents,
            });

            return (
              <article
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-sm transition hover:shadow-md ${
                  plan.highlight
                    ? "border-[#EAB308] ring-2 ring-[#EAB308]/20"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div>
                  {plan.highlight && (
                    <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-[#EAB308] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#111827]">
                      <Sparkles className="h-3 w-3" />
                      Mais Popular
                    </span>
                  )}

                  <h2 className="text-lg font-extrabold text-[#111827]">{plan.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">{plan.description}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-black tracking-tight text-[#111827]">
                      {formatCurrency(plan.priceCents)}
                    </span>
                    <span className="text-xs font-semibold text-[#6B7280]">
                      {CYCLE_LABEL[plan.billingCycle] || "/mês"}
                    </span>
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-5">
                    {plan.benefits.map((benefit, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-[#111827]">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span className="leading-snug">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-extrabold transition ${
                    plan.highlight
                      ? "bg-[#EAB308] text-[#111827] shadow-sm hover:bg-[#D97706] hover:text-white"
                      : "border border-[#EAB308] bg-amber-50 text-[#111827] hover:bg-[#EAB308]"
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  Assinar via WhatsApp
                </a>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
