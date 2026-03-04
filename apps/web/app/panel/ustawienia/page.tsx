"use client";

import { FormEvent, useEffect, useState } from "react";
import { LogOut, Palette, Shield, TriangleAlert, UserRound } from "lucide-react";
import { apiRequest, clearAccessToken, logoutSession } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { applyThemePreference, type ThemePreference } from "@/lib/theme";
import { toastError, toastSuccess } from "@/lib/toast";

type SettingsResponse = {
  locale: string;
  currency: string;
  onboardingStep: string | null;
  onboardingCompletedAt: string | null;
  themePreference: ThemePreference | null;
};

type MeResponse = {
  id: number;
  email: string;
  nickname: string;
  authMethod: "PASSWORD" | "GOOGLE" | "BOTH";
  createdAt: string;
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<MeResponse | null>(null);
  const [nickname, setNickname] = useState("");
  const [themePreference, setThemePreference] = useState<ThemePreference>("SYSTEM");
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState("");

  async function fetchData() {
    try {
      const [me, settings] = await Promise.all([
        apiRequest<MeResponse>("/auth/me"),
        apiRequest<SettingsResponse>("/user-settings")
      ]);
      setProfile(me);
      setNickname(me.nickname);
      const preference = settings.themePreference ?? "SYSTEM";
      setThemePreference(preference);
      applyThemePreference(preference);
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się pobrać ustawień");
    }
  }

  useEffect(() => {
    void fetchData();
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const updated = await apiRequest<MeResponse>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ nickname })
      });
      setProfile(updated);
      setNickname(updated.nickname);
      toastSuccess("Nick został zapisany.");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać profilu");
    }
  }

  async function saveTheme() {
    try {
      await apiRequest("/user-settings", {
        method: "PATCH",
        body: JSON.stringify({ themePreference })
      });
      applyThemePreference(themePreference);
      toastSuccess("Preferencja motywu została zapisana.");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać motywu");
    }
  }

  async function performLogout() {
    try {
      await logoutSession();
      clearAccessToken();
      window.location.assign("/");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się wylogować");
    }
  }

  async function resetData() {
    try {
      await apiRequest("/maintenance/reset-data", { method: "POST" });
      toastSuccess("Dane zostały wyczyszczone i przywrócono domyślne kategorie.");
      setResetModalOpen(false);
      setResetConfirm("");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zresetować danych");
    }
  }

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5 text-teal-600" /> Konto i bezpieczeństwo</CardTitle>
            <p className="text-sm text-foreground/70">
              {profile ? `Zalogowano jako @${profile.nickname}` : "Ładowanie danych konta..."}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border/70 bg-muted/55 p-4 text-sm text-foreground/80">
              <p className="flex items-center gap-2 font-medium text-foreground"><UserRound className="h-4 w-4 text-cyan-600" /> Dane konta</p>
              <p className="mt-2">Email: <span className="font-medium text-foreground">{profile?.email ?? "-"}</span></p>
              <p>Metoda logowania: <span className="font-medium text-foreground">{profile?.authMethod ?? "-"}</span></p>
            </div>

            <form onSubmit={saveProfile} className="space-y-2">
              <label className="text-xs font-medium uppercase tracking-wide text-foreground/65">Nick (2-12 znaków)</label>
              <Input value={nickname} onChange={(event) => setNickname(event.target.value)} required />
              <Button type="submit" variant="secondary">Zapisz nick</Button>
            </form>

            <Button variant="outline" onClick={performLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Wyloguj
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5 text-cyan-600" /> Personalizacja i onboarding</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium uppercase tracking-wide text-foreground/65">Preferencja motywu</label>
              <Select value={themePreference} onChange={(event) => setThemePreference(event.target.value as ThemePreference)}>
                <option value="SYSTEM">System</option>
                <option value="LIGHT">Jasny</option>
                <option value="DARK">Ciemny</option>
              </Select>
              <Button variant="outline" onClick={saveTheme}>Zapisz motyw</Button>
            </div>

            <div className="rounded-xl border border-dashed border-border bg-muted/55 p-4 text-sm text-foreground/80">
              Przewodnik onboarding wróci w kolejnej iteracji jako osobny flow po zalogowaniu.
            </div>
            <Button variant="ghost" disabled>Onboarding (Wkrótce)</Button>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
              <p className="mb-3 flex items-center gap-2 font-medium"><TriangleAlert className="h-4 w-4" /> Strefa ryzyka</p>
              <p>Reset usuwa wpisy, budżety, scenariusze, wishlistę, opłaty stałe i własne kategorie.</p>
              <p>Konto i sesje pozostaną bez zmian.</p>
              <Button
                className="mt-3 bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
                onClick={() => setResetModalOpen(true)}
              >
                Resetuj wszystkie dane
              </Button>
            </div>

            <div className="text-sm text-foreground/80">
              <p>Backup: <code>scripts/backup/backup.sh</code></p>
              <p>Restore: <code>scripts/backup/restore.sh backups/plik.sql.gz</code></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Potwierdź reset danych"
        description="To działanie jest nieodwracalne. Aby kontynuować, wpisz RESET."
      >
        <div className="space-y-4">
          <Input
            placeholder="Wpisz RESET"
            value={resetConfirm}
            onChange={(event) => setResetConfirm(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>Anuluj</Button>
            <Button
              className="bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
              disabled={resetConfirm !== "RESET"}
              onClick={resetData}
            >
              Potwierdzam reset
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
