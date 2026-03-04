"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { ThemeSwitcher } from "@/components/marketing/theme-switcher";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";

type TopNavProps = {
  hasSession: boolean;
};

export function TopNav({ hasSession }: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 py-4">
      <nav className="premium-panel mx-auto w-full max-w-6xl px-3 py-3 md:px-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-3 rounded-xl px-2 py-1 transition hover:bg-card/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-card/85 shadow-soft">
              <Image src="/icon.png" alt={`${APP_NAME} icon`} width={28} height={28} />
            </span>
            <span>
              <span className="block font-display text-lg font-semibold leading-tight text-foreground">{APP_NAME}</span>
              <span className="block text-xs text-foreground/65">{APP_TAGLINE}</span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 text-sm text-foreground/80 md:flex">
            <Link href="/#funkcje" className="transition hover:text-foreground">Funkcje</Link>
            <Link href="/#roadmapa" className="transition hover:text-foreground">Roadmapa</Link>
            <Link href="/co-nas-wyroznia" className="transition hover:text-foreground">Co nas wyróżnia</Link>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <Link href="/konto?tryb=logowanie">
              <Button variant="outline" size="sm">
                <LogIn className="mr-2 h-4 w-4" /> Zaloguj
              </Button>
            </Link>
            <Link href="/konto?tryb=rejestracja">
              <Button size="sm">
                <UserPlus className="mr-2 h-4 w-4" /> Załóż konto
              </Button>
            </Link>
            {hasSession ? (
              <Link href="/panel">
                <Button variant="secondary" size="sm">
                  <ArrowRight className="mr-2 h-4 w-4" /> Panel
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs text-foreground/80 md:hidden">
          <Link href="/#funkcje" className="rounded-full border border-border/70 bg-card/70 px-3 py-1.5">Funkcje</Link>
          <Link href="/#roadmapa" className="rounded-full border border-border/70 bg-card/70 px-3 py-1.5">Roadmapa</Link>
          <Link href="/co-nas-wyroznia" className="rounded-full border border-border/70 bg-card/70 px-3 py-1.5">Co nas wyróżnia</Link>
        </div>
      </nav>
    </header>
  );
}
