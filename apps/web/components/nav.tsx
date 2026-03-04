"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListChecks,
  WalletCards,
  Sparkles,
  Target,
  FlaskConical,
  Settings2
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/wpisy", label: "Wpisy", icon: ListChecks },
  { href: "/panel/budzet", label: "Budżet", icon: WalletCards },
  { href: "/panel/lista-zyczen", label: "Lista życzeń", icon: Sparkles },
  { href: "/panel/cele", label: "Cele", icon: Target },
  { href: "/panel/symulatory", label: "Symulatory", icon: FlaskConical }
] as const;

export function Nav() {
  const pathname = usePathname();
  const settingsActive = pathname === "/panel/ustawienia";

  return (
    <nav className="premium-panel p-2">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group flex items-center gap-2 rounded-xl2 px-3 py-3 text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-glass"
                    : "border border-border/70 bg-card/65 text-foreground hover:-translate-y-0.5 hover:bg-card/90"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-white" : "text-foreground/70")} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>

        <Link
          href="/panel/ustawienia"
          title="Ustawienia"
          aria-label="Ustawienia"
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl2 border transition-all",
            settingsActive
              ? "border-teal-300 bg-teal-500 text-white shadow-glass"
              : "border-border/70 bg-card/70 text-foreground hover:-translate-y-0.5 hover:bg-card/90"
          )}
        >
          <Settings2 className="h-5 w-5" />
        </Link>
      </div>
    </nav>
  );
}
