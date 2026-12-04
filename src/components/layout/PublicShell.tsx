"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CalendarPlus,
  Crown,
  Home,
  Menu,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";

interface PublicShellProps {
  shopName?: string;
  pageTitle?: string;
  hideInstallBanner?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/agendar", label: "Novo Agendamento", icon: CalendarPlus },
  { href: "/meus-agendamentos", label: "Meus Agendamentos", icon: CalendarCheck2 },
  { href: "/planos", label: "Planos / Clube", icon: Crown },
  { href: "/perfil", label: "Perfil", icon: User },
];

function getDefaultTitle(pathname: string, shopName: string): string {
  switch (pathname) {
    case "/":
      return shopName;
    case "/agendar":
      return "Novo Agendamento";
    case "/meus-agendamentos":
      return "Meus Agendamentos";
    case "/planos":
      return "Planos / Clube";
    case "/perfil":
      return "Meu Perfil";
    default:
      return shopName;
  }
}

export function PublicShell({
  shopName = "João Barbershop",
  pageTitle,
  hideInstallBanner = false,
  children,
}: PublicShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const title = pageTitle || getDefaultTitle(pathname, shopName);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegação principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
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
  );

  const renderAdminFooter = (onNavigate?: () => void) => (
    <div className="border-t border-[#E5E7EB] p-3 pb-safe">
      <Link
        href="/admin"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#6B7280] transition hover:bg-gray-100 hover:text-[#111827]"
      >
        <ShieldCheck className="h-4 w-4 text-amber-600" />
        <span>Painel do Barbeiro</span>
      </Link>
    </div>
  );

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#F7F7F8] text-[#111827]">
      {/* DESKTOP SIDEBAR FIXA (≥ 1024px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-[#E5E7EB] bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-[#E5E7EB] px-5 py-5">
          <Link href="/" className="flex items-center gap-3 group">
            <BrandLogo size={46} />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-[#111827] group-hover:text-amber-700 transition">
                {shopName}
              </p>
              <p className="text-[11px] font-medium text-[#6B7280]">Agendamento Online</p>
            </div>
          </Link>
        </div>

        {renderNavLinks()}
        {renderAdminFooter()}
      </aside>

      {/* MOBILE TOP BAR (< 1024px) */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md pt-safe lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#111827] transition hover:bg-gray-100 active:scale-95"
          >
            <Menu className="h-5 w-5" />
          </button>

          <span className="truncate px-2 text-sm font-extrabold tracking-tight text-[#111827]">
            {title}
          </span>

          <Link
            href="/perfil"
            aria-label="Meu Perfil"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
              pathname === "/perfil"
                ? "bg-amber-50 text-amber-600 ring-1 ring-amber-200"
                : "text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
            }`}
          >
            <User className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* MOBILE SLIDE-OVER DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl pt-safe">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3"
              >
                <BrandLogo size={42} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#111827]">{shopName}</p>
                  <p className="text-[11px] text-[#6B7280]">Imagem • Presença • Confiança</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 hover:text-[#111827]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderNavLinks(() => setDrawerOpen(false))}
            {renderAdminFooter(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="min-w-0 lg:pl-[260px]">
        <main className="mx-auto w-full min-w-0 max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-24 lg:pb-12">
          {!hideInstallBanner && <InstallPwaBanner />}
          {children}
        </main>
      </div>
    </div>
  );
}
