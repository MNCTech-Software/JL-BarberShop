"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { apiFetch } from "@/lib/api-client";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [mode, setMode] = useState<"pin" | "password">("pin");
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("admin@joaobarbershop.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const payload =
        mode === "pin"
          ? { mode: "pin", pin }
          : { mode: "password", email, password };

      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Credenciais inválidas.");
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setErrorMsg("Erro de conexão ao autenticar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F7F8] px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandLogo size={72} className="shadow-md rounded-full" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#111827]">
            Painel João Barbershop
          </h1>
          <p className="mt-1 text-xs text-[#6B7280]">
            Área administrativa para gestão da agenda, equipe e serviços.
          </p>
          {IS_STATIC_PREVIEW && (
            <p className="mt-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
              Prévia interativa · PIN de acesso: 1234
            </p>
          )}
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5E7EB] bg-[#F7F7F8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("pin");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                mode === "pin"
                  ? "bg-[#EAB308] text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              PIN Rápido
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("password");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                mode === "password"
                  ? "bg-[#EAB308] text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              E-mail e Senha
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {mode === "pin" ? (
              <div>
                <label htmlFor="pin" className="mb-1.5 block text-xs font-bold text-[#111827]">
                  PIN de acesso
                </label>
                <input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-[#111827] placeholder:tracking-normal placeholder:text-gray-400 focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                />
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-bold text-[#111827]">
                    E-mail administrativo
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-xs font-bold text-[#111827]"
                  >
                    Senha
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F8] px-4 py-3 text-sm text-[#111827] focus:border-[#EAB308] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EAB308]/20"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EAB308] px-4 py-3.5 text-sm font-extrabold text-[#111827] shadow-sm transition hover:bg-[#D97706] hover:text-white disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Entrar no Painel
                </>
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para o app de clientes
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7F7F8]">
          <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
