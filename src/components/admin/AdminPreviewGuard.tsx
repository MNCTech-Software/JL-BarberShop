"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { getPreviewAdminName, isPreviewAdminAuthenticated } from "@/lib/static-preview";

interface AdminPreviewGuardProps {
  shopName: string;
  children: React.ReactNode;
}

/**
 * Na prévia estática (GitHub Pages), protege as rotas /admin no cliente
 * usando a sessão local criada pelo /admin/login (PIN 1234).
 */
export function AdminPreviewGuard({ shopName, children }: AdminPreviewGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);
  const [adminName, setAdminName] = useState("João (Dono)");

  useEffect(() => {
    if (!isPreviewAdminAuthenticated()) {
      const next = pathname && pathname.startsWith("/admin") ? pathname : "/admin";
      router.replace(`/admin/login?next=${encodeURIComponent(next)}`);
      return;
    }
    setAdminName(getPreviewAdminName());
    setAuthorized(true);
  }, [pathname, router]);

  if (!authorized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F7F8]">
        <Loader2 className="h-6 w-6 animate-spin text-[#EAB308]" />
      </div>
    );
  }

  return (
    <AdminShell adminName={adminName} shopName={shopName}>
      {children}
    </AdminShell>
  );
}
