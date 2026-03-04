"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { apiRequest, clearAccessToken } from "@/components/api";

type Props = {
  children: React.ReactNode;
};

function sanitizePanelPath(path: string) {
  return path.startsWith("/panel") ? path : "/panel";
}

export function PanelAuthGate({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    async function validateSession() {
      const nextPath = sanitizePanelPath(pathname || "/panel");

      try {
        await apiRequest<{ id: number; email: string; nickname: string }>("/auth/me");
        if (active) {
          setAllowed(true);
        }
      } catch {
        clearAccessToken();
        router.replace(`/konto?powod=auth&tryb=logowanie&next=${encodeURIComponent(nextPath)}`);
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void validateSession();

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (checking && !allowed) {
    return (
      <main className="mx-auto flex w-full max-w-3xl p-4 pt-16 md:p-8">
        <div className="premium-panel w-full p-6 text-sm text-foreground/80">
          <p className="inline-flex items-center gap-2 font-semibold text-foreground">
            <ShieldAlert className="h-4 w-4 text-amber-500" /> Sprawdzamy sesję konta...
          </p>
          <p className="mt-2">Przygotowujemy bezpieczny dostęp do panelu.</p>
        </div>
      </main>
    );
  }

  if (!allowed) {
    return null;
  }

  return <>{children}</>;
}
