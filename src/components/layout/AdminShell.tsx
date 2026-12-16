"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Ban,
  CalendarDays,
  ExternalLink,
  LogOut,
  Scissors,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { apiFetch } from "@/lib/api-client";

interface AdminShellProps {
  adminName: string;
  shopName?: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Agenda", icon: CalendarDays },
  { href: "/admin/bloqueios", label: "Bloqueios", icon: Ban },
  { href: "/admin/servicos", label: "Serviços & Planos", icon: Scissors },
  { href: "/admin/barbeiros", label: "Equipe & Horários", icon: Users },
];

const MOBILE_LABELS: Record<string, string> = {
  "/admin": "Agenda",
  "/admin/bloqueios": "Bloqueios",
  "/admin/servicos": "Serviços",
  "/admin/barbeiros": "Equipe",
};

export function AdminShell({
  adminName,
  shopName = "João Barbershop",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-dvh bg-[#F7F7F8] text-[#111827]">
      {/* DESKTOP SIDEBAR FIXA (≥ 1024px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-[#E5E7EB] bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-[#E5E7EB] px-5 py-5">
          <Link href="/admin" className="flex items-center gap-3">
            <BrandLogo size={44} />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-[#111827]">{shopName}</p>
              <p className="truncate text-[11px] font-semibold text-amber-600">
                Admin · {adminName}
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegação administrativa">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-amber-50 text-[#111827] ring-1 ring-amber-200/80"
                    : "text-[#6B7280] hover:bg-gray-100/80 hover:text-[#111827]"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    active
                      ? "bg-[#EAB308] text-[#111827] shadow-xs"
                      : "bg-gray-100 text-gray-500 group-hover:bg-amber-50 group-hover:text-amber-600"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-[#E5E7EB] p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#6B7280] transition hover:bg-gray-100 hover:text-[#111827]"
          >
            <ExternalLink className="h-4 w-4 text-amber-600" />
            <span>Ver App do Cliente</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair do Painel</span>
          </button>
        </div>
      </aside>

      {/* MOBILE TOP BAR (< 1024px) */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md pt-safe lg:hidden">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={36} />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-[#111827]">{shopName}</p>
              <p className="truncate text-[11px] font-semibold text-amber-600">{adminName}</p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/"
              title="Ver app do cliente"
              className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cliente</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="lg:pl-[260px]">
        <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM TABS (< 1024px) */}
      <nav
        aria-label="Menu rápido administrativo"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-xl pb-safe lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-1 py-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active ? "text-amber-600" : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-amber-100 text-amber-700" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{MOBILE_LABELS[item.href] || item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
