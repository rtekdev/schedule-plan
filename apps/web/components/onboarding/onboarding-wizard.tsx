"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronRight, Info, LogIn, Mail, Sparkles, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { checklist, onboardingLabels, onboardingOrder, type OnboardingStepId } from "@/lib/onboarding";
import { apiRequest } from "@/components/api";
import {
  ONBOARDING_OPEN_EVENT,
  sanitizePanelNextPath,
  type LandingEntryMode,
  type OnboardingLaunchPayload
} from "@/lib/onboarding-launcher";

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type Category = { id: number; type: "EXPENSE" | "INCOME"; name: string };
type StatusResponse = { completed: boolean; step: OnboardingStepId; completedAt: string | null };
type AuthMode = "register" | "login" | "google-complete";

const stepsWithoutWelcome = onboardingOrder.filter((step) => step !== "WELCOME");

export function OnboardingWizard() {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<OnboardingStepId>("WELCOME");
  const [loginOnlyFlow, setLoginOnlyFlow] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string | undefined>(undefined);
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerNickname, setRegisterNickname] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [googleNickname, setGoogleNickname] = useState("");

  const [incomeAmount, setIncomeAmount] = useState("5500");
  const [monthlyFixed, setMonthlyFixed] = useState("1200");
  const [budgetLimit, setBudgetLimit] = useState("1800");

  const progressSteps = loginOnlyFlow ? stepsWithoutWelcome : onboardingOrder;
  const progress = useMemo(() => {
    const index = progressSteps.indexOf(step);
    return Math.max(1, index + 1);
  }, [progressSteps, step]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const payload = (event as CustomEvent<OnboardingLaunchPayload>).detail;
      if (!payload) return;
      void bootstrap(payload.mode, payload.nextPath, payload.pendingToken);
    };

    window.addEventListener(ONBOARDING_OPEN_EVENT, handleOpen as EventListener);
    return () => window.removeEventListener(ONBOARDING_OPEN_EVENT, handleOpen as EventListener);
  }, []);

  async function bootstrap(mode: LandingEntryMode, requestedNextPath?: string, oauthPendingToken?: string) {
    setVisible(true);
    setLoading(true);
    setError(null);
    setMessage(null);
    setLoginOnlyFlow(mode === "login");
    setNextPath(sanitizePanelNextPath(requestedNextPath));
    setPendingToken(oauthPendingToken ?? null);

    try {
      const authStatus = await apiRequest<{ hasAnyUser: boolean }>("/auth/status", undefined, {
        retryAuth: false
      });
      setAccountExists(authStatus.hasAnyUser);

      if (oauthPendingToken) {
        setAuthMode("google-complete");
        setStep("ACCOUNT_SETUP");
        return;
      }

      if (mode === "login") {
        setAuthMode(authStatus.hasAnyUser ? "login" : "register");
        setStep("ACCOUNT_SETUP");
        if (!authStatus.hasAnyUser) {
          setMessage("Nie znaleziono konta. Najpierw utwórz konto e-mail + hasło.");
        }
        return;
      }

      try {
        const status = await apiRequest<StatusResponse>("/onboarding/status");
        if (status.completed) {
          window.location.assign(sanitizePanelNextPath(requestedNextPath) ?? "/panel");
          return;
        }
        setStep(status.step);
      } catch {
        setStep("WELCOME");
      }
    } catch {
      setStep(mode === "login" ? "ACCOUNT_SETUP" : "WELCOME");
    } finally {
      setLoading(false);
    }
  }

  async function setServerStep(nextStep: OnboardingStepId) {
    try {
      await apiRequest("/onboarding/step", {
        method: "PATCH",
        body: JSON.stringify({ step: nextStep })
      });
    } catch {
      // no-op: UI state still advances
    }
    setStep(nextStep);
  }

  async function registerAccount() {
    try {
      setError(null);
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: registerEmail,
          password: registerPassword,
          nickname: registerNickname
        })
      });
      setMessage("Konto utworzone. Witaj w Saldii.");
      setRegisterPassword("");
      setAccountExists(true);
      await setServerStep("ACCOUNT_SETUP");
      if (loginOnlyFlow) {
        setVisible(false);
        window.location.assign(nextPath ?? "/panel");
        return;
      }
      setStep("QUICK_SETUP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się utworzyć konta");
    }
  }

  async function loginAccount() {
    try {
      setError(null);
      await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword
        })
      });
      setMessage("Zalogowano pomyślnie.");
      setLoginPassword("");
      await setServerStep("ACCOUNT_SETUP");
      if (loginOnlyFlow) {
        setVisible(false);
        window.location.assign(nextPath ?? "/panel");
        return;
      }
      setStep("QUICK_SETUP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Niepoprawny email lub hasło");
    }
  }

  function startGoogleAuth() {
    const next = nextPath ?? "/panel";
    window.location.assign(`${apiBase}/auth/google/start?next=${encodeURIComponent(next)}`);
  }

  async function completeGoogleSignup() {
    if (!pendingToken) return;
    try {
      setError(null);
      await apiRequest("/auth/google/complete", {
        method: "POST",
        body: JSON.stringify({
          pendingToken,
          nickname: googleNickname
        })
      });
      setPendingToken(null);
      setGoogleNickname("");
      setMessage("Konto Google zostało ukończone.");
      await setServerStep("ACCOUNT_SETUP");
      if (loginOnlyFlow) {
        setVisible(false);
        window.location.assign(nextPath ?? "/panel");
        return;
      }
      setStep("QUICK_SETUP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się dokończyć logowania Google");
    }
  }

  async function quickSetup() {
    try {
      setError(null);
      const categories = await apiRequest<Category[]>("/categories");
      const incomeCategory = categories.find((category) => category.type === "INCOME");
      const expenseCategory = categories.find((category) => category.type === "EXPENSE");

      if (!incomeCategory || !expenseCategory) {
        throw new Error("Brak wymaganych kategorii startowych.");
      }

      const today = new Date().toISOString().slice(0, 10);
      const yearMonth = new Date().toISOString().slice(0, 7);

      await apiRequest("/entries", {
        method: "POST",
        body: JSON.stringify({
          categoryId: incomeCategory.id,
          type: "INCOME",
          status: "ACTUAL",
          amountCents: Math.round(Number(incomeAmount) * 100),
          date: today,
          note: "Onboarding: przychód startowy"
        })
      });

      await apiRequest("/recurring-rules", {
        method: "POST",
        body: JSON.stringify({
          name: "Stała opłata startowa",
          categoryId: expenseCategory.id,
          type: "EXPENSE",
          amountCents: Math.round(Number(monthlyFixed) * 100),
          frequency: "MONTHLY",
          nextRunDate: today,
          note: "Onboarding"
        })
      });

      await apiRequest(`/budgets/${yearMonth}`, {
        method: "POST",
        body: JSON.stringify({
          limits: [{ categoryId: expenseCategory.id, limitCents: Math.round(Number(budgetLimit) * 100) }]
        })
      });

      setMessage("Setup podstawowy gotowy.");
      await setServerStep("QUICK_SETUP");
      setStep("HOW_IT_WORKS");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się wykonać szybkiej konfiguracji");
    }
  }

  async function completeOnboarding() {
    try {
      setError(null);
      await apiRequest("/onboarding/complete", { method: "POST" });
      setStep("DONE");
      setVisible(false);
      window.location.assign(nextPath ?? "/panel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zakończyć onboardingu");
    }
  }

  function closeWizard() {
    setVisible(false);
    setError(null);
    setMessage(null);
    setLoginOnlyFlow(false);
    setNextPath(undefined);
    setPendingToken(null);
  }

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-2xl"
        >
          <Card className="border-border/80 bg-card/95">
            <CardHeader>
              <div className="mb-3 flex items-center justify-between">
                <Badge variant="accent">Onboarding premium</Badge>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-foreground/70">
                    {progress}/{progressSteps.length}
                  </span>
                  <Button variant="ghost" size="sm" onClick={closeWizard}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <CardTitle>{onboardingLabels[step]}</CardTitle>
              <CardDescription>Prowadzimy Cię krok po kroku, żeby aplikacja od razu miała sensowne dane.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="rounded-xl border border-border/70 bg-muted/60 p-4 text-sm text-foreground/75">
                  Przygotowujemy konfigurację wejścia...
                </div>
              ) : null}

              {!loading && step === "WELCOME" ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border/60 bg-muted/60 p-4 text-sm text-foreground/80">
                    W 2-3 minuty utworzysz konto, dodasz podstawowe dane i dostaniesz gotowy panel.
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setLoginOnlyFlow(false);
                        setAuthMode("register");
                        setStep("ACCOUNT_SETUP");
                      }}
                    >
                      <UserPlus className="mr-2 h-4 w-4" /> Załóż konto
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setLoginOnlyFlow(true);
                        setAuthMode(accountExists ? "login" : "register");
                        setStep("ACCOUNT_SETUP");
                      }}
                    >
                      <LogIn className="mr-2 h-4 w-4" /> Mam konto, zaloguj się
                    </Button>
                  </div>
                </div>
              ) : null}

              {!loading && step === "ACCOUNT_SETUP" ? (
                <div className="space-y-4">
                  {pendingToken ? (
                    <div className="space-y-3">
                      <p className="text-sm text-foreground/80">Dokończ logowanie Google, ustawiając unikalny nick (2-12 znaków).</p>
                      <Input
                        value={googleNickname}
                        onChange={(event) => setGoogleNickname(event.target.value)}
                        placeholder="np. saldia.user"
                      />
                      <div className="flex justify-end gap-2">
                        <Button onClick={completeGoogleSignup}>Dokończ konto Google</Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant={authMode === "register" ? "secondary" : "outline"}
                          onClick={() => setAuthMode("register")}
                        >
                          <UserPlus className="mr-2 h-4 w-4" /> Rejestracja
                        </Button>
                        <Button
                          variant={authMode === "login" ? "secondary" : "outline"}
                          onClick={() => setAuthMode("login")}
                        >
                          <LogIn className="mr-2 h-4 w-4" /> Logowanie
                        </Button>
                        <Button variant="ghost" onClick={startGoogleAuth}>
                          <Mail className="mr-2 h-4 w-4" /> Kontynuuj z Google
                        </Button>
                      </div>

                      {authMode === "register" ? (
                        <div className="grid gap-3">
                          <Input
                            type="email"
                            value={registerEmail}
                            onChange={(event) => setRegisterEmail(event.target.value)}
                            placeholder="Email"
                          />
                          <Input
                            type="password"
                            value={registerPassword}
                            onChange={(event) => setRegisterPassword(event.target.value)}
                            placeholder="Hasło (min. 12 znaków, duża/mała/cyfra/specjalny)"
                          />
                          <Input
                            value={registerNickname}
                            onChange={(event) => setRegisterNickname(event.target.value)}
                            placeholder="Nick 2-12 znaków (a-z, 0-9, _, .)"
                          />
                          <div className="flex justify-end">
                            <Button onClick={registerAccount}>Utwórz konto</Button>
                          </div>
                        </div>
                      ) : null}

                      {authMode === "login" ? (
                        <div className="grid gap-3">
                          <Input
                            type="email"
                            value={loginEmail}
                            onChange={(event) => setLoginEmail(event.target.value)}
                            placeholder="Email"
                          />
                          <Input
                            type="password"
                            value={loginPassword}
                            onChange={(event) => setLoginPassword(event.target.value)}
                            placeholder="Hasło"
                          />
                          <div className="flex justify-end">
                            <Button onClick={loginAccount}>Zaloguj</Button>
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              ) : null}

              {!loading && step === "QUICK_SETUP" ? (
                <div className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-sm text-foreground/80">Przychód startowy (PLN)</label>
                      <Input type="number" value={incomeAmount} onChange={(event) => setIncomeAmount(event.target.value)} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-foreground/80">Stała opłata (PLN)</label>
                      <Input type="number" value={monthlyFixed} onChange={(event) => setMonthlyFixed(event.target.value)} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-foreground/80">Budżet (PLN)</label>
                      <Input type="number" value={budgetLimit} onChange={(event) => setBudgetLimit(event.target.value)} />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button onClick={quickSetup}>
                      <Sparkles className="mr-2 h-4 w-4" /> Wykonaj szybki setup
                    </Button>
                  </div>
                </div>
              ) : null}

              {!loading && step === "HOW_IT_WORKS" ? (
                <div className="space-y-4">
                  <ul className="space-y-2 text-sm text-foreground/80">
                    <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4 text-teal-600" /> Dashboard: szybki przegląd salda i trendów.</li>
                    <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4 text-teal-600" /> Wpisy: dodawaj wydatki/przychody i planowane pozycje.</li>
                    <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4 text-teal-600" /> Plan: budżet, opłaty stałe i wishlista.</li>
                    <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4 text-teal-600" /> Ustawienia: konto, bezpieczeństwo i restart onboarding.</li>
                  </ul>
                  <div className="rounded-xl border border-cyan-200/70 bg-cyan-50 p-3 text-xs text-cyan-700 dark:border-cyan-900/60 dark:bg-cyan-950/40 dark:text-cyan-200">
                    <Info className="mr-1 inline h-4 w-4" /> Możesz wrócić do przewodnika w każdej chwili z Ustawień.
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={completeOnboarding}>Zakończ onboarding</Button>
                  </div>
                </div>
              ) : null}

              {!loading && step === "DONE" ? (
                <div className="space-y-3">
                  {checklist.map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm text-foreground/80">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {item}
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="space-y-2">
                <Notice message={message} variant="success" />
                <Notice message={error} variant="error" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
