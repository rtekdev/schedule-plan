"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, CheckCircle2, Circle, Clock3, LogIn, Mail, UserPlus } from "lucide-react";
import { ApiError, apiRequest } from "@/components/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { sanitizePanelNextPath } from "@/lib/onboarding-launcher";
import { toastError, toastSuccess } from "@/lib/toast";

type AuthMode = "logowanie" | "rejestracja";

type AuthSessionResponse = {
  accessToken: string;
  user: {
    id: number;
    email: string;
    nickname: string;
    authMethod: "PASSWORD" | "GOOGLE" | "BOTH";
    createdAt: string;
  };
};

const nicknamePattern = /^[a-z0-9._]{2,12}$/;
const nicknameAllowedPattern = /^[a-z0-9._]*$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ValidationResult = {
  isValid: boolean;
  message: string;
};

type PasswordCheck = {
  label: string;
  passed: boolean;
};

type PasswordStrength = {
  score: number;
  label: string;
  toneClass: string;
  checks: PasswordCheck[];
  isValid: boolean;
};

type ApiErrorIssue = {
  path?: Array<string | number>;
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  issues?: ApiErrorIssue[];
};

const benefitItems = [
  "Panel analityczny z plan-vs-actual i raportami PDF",
  "Budżety, opłaty stałe, wyzwania i liga postępu",
  "What-if symulatory dla decyzji finansowych",
  "Lokal-first i pełna kontrola nad danymi"
] as const;

function validateNickname(value: string): ValidationResult {
  if (!value) {
    return {
      isValid: false,
      message: "Ustaw swój unikalny nick (2-12 znaków)."
    };
  }
  if (value.length < 2) {
    return {
      isValid: false,
      message: "Nick jest za krótki. Minimum to 2 znaki."
    };
  }
  if (value.length > 12) {
    return {
      isValid: false,
      message: "Nick jest za długi. Maksymalnie 12 znaków."
    };
  }
  if (!nicknameAllowedPattern.test(value)) {
    return {
      isValid: false,
      message: "Dozwolone znaki: a-z, 0-9, kropka i podkreślenie."
    };
  }
  if (value !== value.toLowerCase()) {
    return {
      isValid: false,
      message: "Użyj małych liter dla spójnego nicku incognito."
    };
  }

  return {
    isValid: nicknamePattern.test(value),
    message: "Świetnie, ten format nicku wygląda poprawnie."
  };
}

function validateEmail(value: string): ValidationResult {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return {
      isValid: false,
      message: "Podaj adres e-mail, aby kontynuować."
    };
  }

  if (!emailPattern.test(normalized)) {
    return {
      isValid: false,
      message: "Sprawdź format e-maila, np. adres@domena.pl."
    };
  }

  return {
    isValid: true,
    message: "Adres e-mail wygląda poprawnie."
  };
}

function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks: PasswordCheck[] = [
    { label: "Minimum 12 znaków", passed: password.length >= 12 },
    { label: "Mała litera", passed: /[a-z]/.test(password) },
    { label: "Duża litera", passed: /[A-Z]/.test(password) },
    { label: "Cyfra", passed: /[0-9]/.test(password) },
    { label: "Znak specjalny", passed: /[^A-Za-z0-9]/.test(password) }
  ];

  const complexityPoints = checks.slice(1).reduce((acc, check) => acc + (check.passed ? 14 : 0), 0);
  const lengthPoints = Math.min(password.length, 20) * 2;
  const allPassed = checks.every((check) => check.passed);
  const score = Math.min(allPassed ? Math.max(lengthPoints + complexityPoints, 88) : lengthPoints + complexityPoints, 100);

  if (score >= 85) {
    return { score, label: "Bardzo mocne", toneClass: "bg-emerald-500", checks, isValid: allPassed };
  }
  if (score >= 65) {
    return { score, label: "Mocne", toneClass: "bg-cyan-500", checks, isValid: allPassed };
  }
  if (score >= 40) {
    return { score, label: "Średnie", toneClass: "bg-amber-500", checks, isValid: allPassed };
  }
  return { score, label: "Słabe", toneClass: "bg-rose-500", checks, isValid: allPassed };
}

function normalizeMessage(message: string) {
  const compact = message.trim();
  if (!compact) return "Wystąpił problem podczas komunikacji z serwerem.";

  const dictionary: Record<string, string> = {
    "Validation error": "Błąd walidacji danych.",
    "Internal server error": "Wewnętrzny błąd serwera. Spróbuj ponownie za chwilę.",
    Unauthorized: "Twoja sesja wygasła lub jest nieprawidłowa.",
    "Invalid registration payload": "Niepoprawne dane rejestracji.",
    "Invalid login payload": "Niepoprawne dane logowania.",
    "Missing refresh token": "Brak tokenu odświeżania sesji.",
    "Invalid refresh token": "Token odświeżania sesji jest nieprawidłowy lub wygasł."
  };

  return dictionary[compact] ?? compact;
}

function getFieldIssueMessage(payload: ApiErrorPayload, field: "email" | "password" | "nickname"): string | null {
  if (!Array.isArray(payload.issues)) {
    return null;
  }

  for (const issue of payload.issues) {
    const path = Array.isArray(issue.path) ? issue.path : [];
    const key = String(path[0] ?? "");
    if (key !== field) {
      continue;
    }

    const issueMessage = issue.message ?? "";
    if (field === "email") {
      return "Adres e-mail ma niepoprawny format.";
    }
    if (field === "password") {
      if (/12/i.test(issueMessage)) return "Hasło musi mieć co najmniej 12 znaków.";
      if (/lowercase|mała/i.test(issueMessage)) return "Hasło musi zawierać małą literę.";
      if (/uppercase|duża/i.test(issueMessage)) return "Hasło musi zawierać dużą literę.";
      if (/digit|cyfra/i.test(issueMessage)) return "Hasło musi zawierać cyfrę.";
      if (/special|specjal/i.test(issueMessage)) return "Hasło musi zawierać znak specjalny.";
      return "Hasło nie spełnia wymagań bezpieczeństwa.";
    }

    if (/regex|match/i.test(issueMessage)) {
      return "Nick może zawierać tylko: a-z, 0-9, kropkę i podkreślenie.";
    }
    return "Nick musi mieć od 2 do 12 znaków.";
  }

  return null;
}

function mapAuthError(error: unknown, mode: AuthMode): string {
  if (error instanceof TypeError) {
    return "Brak połączenia z serwerem. Sprawdź internet lub uruchom API i spróbuj ponownie.";
  }

  if (error instanceof ApiError) {
    const payload = (error.payload ?? {}) as ApiErrorPayload;
    const backendMessage = normalizeMessage(error.message);
    const messageLower = backendMessage.toLowerCase();

    if (error.status === 429) {
      return "Wykryto zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.";
    }

    if (error.status >= 500) {
      return "Serwer chwilowo nie odpowiada. Spróbuj ponownie za moment.";
    }

    if (mode === "logowanie") {
      if (error.status === 401) {
        return "Nie udało się zalogować. Sprawdź e-mail i hasło.";
      }
      if (error.status === 400) {
        return getFieldIssueMessage(payload, "email") ?? "Sprawdź poprawność danych logowania.";
      }
      return backendMessage;
    }

    if (error.status === 409) {
      if (messageLower.includes("nick")) {
        return "Ten nick jest już zajęty. Wybierz inny, najlepiej krótki i unikalny.";
      }
      if (messageLower.includes("email")) {
        return "To konto e-mail jest już zarejestrowane. Zaloguj się lub użyj innego adresu.";
      }
      return "Nie udało się utworzyć konta, bo część danych jest już zajęta.";
    }

    if (error.status === 400) {
      return (
        getFieldIssueMessage(payload, "email") ??
        getFieldIssueMessage(payload, "password") ??
        getFieldIssueMessage(payload, "nickname") ??
        "Sprawdź formularz. Część danych wymaga poprawy."
      );
    }

    return backendMessage;
  }

  return "Wystąpił nieoczekiwany problem. Spróbuj ponownie.";
}

function KontoPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>("logowanie");
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerNickname, setRegisterNickname] = useState("");

  const nextPath = useMemo(() => sanitizePanelNextPath(searchParams.get("next")), [searchParams]);
  const authReason = searchParams.get("powod") === "auth";
  const nicknameValidation = useMemo(() => validateNickname(registerNickname.trim()), [registerNickname]);
  const passwordStrength = useMemo(() => evaluatePasswordStrength(registerPassword), [registerPassword]);
  const loginEmailValidation = useMemo(() => validateEmail(loginEmail), [loginEmail]);
  const registerEmailValidation = useMemo(() => validateEmail(registerEmail), [registerEmail]);

  useEffect(() => {
    const tryb = searchParams.get("tryb");
    if (tryb === "rejestracja" || tryb === "logowanie") {
      setMode(tryb);
    } else {
      setMode("logowanie");
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;

    async function validate() {
      try {
        await apiRequest("/auth/me");
        if (active) {
          router.replace(nextPath ?? "/panel");
          return;
        }
      } catch {
        // not logged in
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    void validate();
    return () => {
      active = false;
    };
  }, [nextPath, router]);

  async function submitLogin(event: FormEvent) {
    event.preventDefault();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!validateEmail(normalizedEmail).isValid) {
      setError("Podaj poprawny adres e-mail, aby się zalogować.");
      return;
    }
    if (!loginPassword) {
      setError("Wpisz hasło do konta.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await apiRequest<AuthSessionResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          password: loginPassword
        })
      });
      toastSuccess("Witaj ponownie. Logowanie zakończone pomyślnie.");
      router.replace(nextPath ?? "/panel");
    } catch (err) {
      const message = mapAuthError(err, "logowanie");
      setError(message);
      toastError(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitRegister(event: FormEvent) {
    event.preventDefault();
    const normalizedEmail = registerEmail.trim().toLowerCase();
    const normalizedNickname = registerNickname.trim();
    if (!validateEmail(normalizedEmail).isValid) {
      setError("Podaj poprawny adres e-mail do rejestracji.");
      return;
    }
    if (!nicknameValidation.isValid) {
      setError("Nick wymaga poprawy. Użyj 2-12 znaków: a-z, 0-9, kropka lub podkreślenie.");
      return;
    }
    if (!passwordStrength.isValid) {
      setError("Hasło nie spełnia wymagań bezpieczeństwa. Uzupełnij brakujące warunki.");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      await apiRequest<AuthSessionResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          password: registerPassword,
          nickname: normalizedNickname
        })
      });
      toastSuccess("Konto jest gotowe. Możesz od razu przejść do panelu.");
      router.replace(nextPath ?? "/panel");
    } catch (err) {
      const message = mapAuthError(err, "rejestracja");
      setError(message);
      toastError(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="marketing-shell min-h-screen px-4 py-16">
        <div className="mx-auto flex w-full max-w-3xl justify-center">
          <Card className="w-full max-w-xl">
            <CardContent className="p-6 text-sm text-foreground/80">
              Sprawdzamy sesję i przygotowujemy bezpieczny dostęp...
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="marketing-shell min-h-screen px-4 pb-10">
      <header className="sticky top-0 z-40 py-4">
        <nav className="premium-panel mx-auto flex w-full max-w-6xl items-center justify-between px-3 py-3 md:px-5">
          <Link href="/" className="inline-flex items-center gap-3 rounded-xl px-2 py-1 transition hover:bg-card/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-card/85 shadow-soft">
              <Image src="/icon.png" alt={`${APP_NAME} icon`} width={28} height={28} />
            </span>
            <span>
              <span className="block font-display text-lg font-semibold leading-tight text-foreground">{APP_NAME}</span>
              <span className="block text-xs text-foreground/65">{APP_TAGLINE}</span>
            </span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-foreground/80 transition hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Wróć na stronę główną
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl gap-5 pt-3 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="w-full">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Dostęp do panelu</Badge>
              {nextPath ? (
                <span className="rounded-lg border border-border/70 bg-card/70 px-3 py-1 text-xs text-foreground/70">
                  Po zalogowaniu wrócisz do: <code>{nextPath}</code>
                </span>
              ) : null}
            </div>
            <CardTitle className="text-2xl md:text-3xl">
              {mode === "logowanie" ? "Zaloguj się do Saldii" : "Załóż konto w Saldii"}
            </CardTitle>
            <CardDescription>
              {mode === "logowanie"
                ? "Kontynuuj pracę nad budżetem i planem finansowym."
                : "Utwórz konto, ustaw nick incognito i przejdź do panelu."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {authReason ? (
              <Notice variant="info" message="Aby wejść do panelu, zaloguj się." />
            ) : null}
            <Notice variant="error" message={error} />

            <div className="inline-flex rounded-xl border border-border/70 bg-card/70 p-1">
              <button
                type="button"
                onClick={() => setMode("logowanie")}
                className="relative rounded-lg px-4 py-2 text-sm font-semibold transition"
              >
                {mode === "logowanie" ? (
                  <motion.span
                    layoutId="konto-auth-mode"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-foreground"
                  />
                ) : null}
                <span className={`relative z-10 ${mode === "logowanie" ? "text-background" : "text-foreground/75"}`}>
                  Logowanie
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode("rejestracja")}
                className="relative rounded-lg px-4 py-2 text-sm font-semibold transition"
              >
                {mode === "rejestracja" ? (
                  <motion.span
                    layoutId="konto-auth-mode"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-foreground"
                  />
                ) : null}
                <span className={`relative z-10 ${mode === "rejestracja" ? "text-background" : "text-foreground/75"}`}>
                  Rejestracja
                </span>
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {mode === "logowanie" ? (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="space-y-3"
                  onSubmit={submitLogin}
                >
                  <Input
                    type="email"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                    placeholder="adres@domena.pl"
                    required
                  />
                  <p className={`text-xs ${loginEmailValidation.isValid ? "text-emerald-600 dark:text-emerald-300" : "text-foreground/68"}`}>
                    {loginEmail ? loginEmailValidation.message : "Użyj adresu e-mail przypisanego do konta."}
                  </p>
                  <Input
                    type="password"
                    value={loginPassword}
                    onChange={(event) => setLoginPassword(event.target.value)}
                    placeholder="Hasło do konta"
                    required
                  />
                  <Button disabled={submitting} type="submit" className="w-full">
                    <LogIn className="mr-2 h-4 w-4" /> {submitting ? "Logowanie..." : "Zaloguj"}
                  </Button>
                </motion.form>
              ) : (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="space-y-3"
                  onSubmit={submitRegister}
                >
                  <Input
                    type="email"
                    value={registerEmail}
                    onChange={(event) => setRegisterEmail(event.target.value)}
                    placeholder="adres@domena.pl"
                    required
                  />
                  <p className={`text-xs ${registerEmailValidation.isValid ? "text-emerald-600 dark:text-emerald-300" : "text-foreground/68"}`}>
                    {registerEmail ? registerEmailValidation.message : "Na ten adres wyślemy informacje o koncie."}
                  </p>
                  <Input
                    type="password"
                    value={registerPassword}
                    onChange={(event) => setRegisterPassword(event.target.value)}
                    placeholder="Ustaw hasło"
                    required
                  />

                  <div className="space-y-2 rounded-xl border border-border/70 bg-muted/45 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-foreground/65">Siła hasła</p>
                      <p className="text-xs font-semibold text-foreground/80">{passwordStrength.label}</p>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={false}
                        animate={{ width: `${passwordStrength.score}%` }}
                        transition={{ duration: 0.24, ease: "easeOut" }}
                        className={`h-full ${passwordStrength.toneClass}`}
                      />
                    </div>
                    <div className="grid gap-1 text-xs text-foreground/75 sm:grid-cols-2">
                      {passwordStrength.checks.map((check) => (
                        <p key={check.label} className="inline-flex items-center gap-1.5">
                          {check.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-foreground/40" />
                          )}
                          {check.label}
                        </p>
                      ))}
                    </div>
                  </div>

                  <Input
                    value={registerNickname}
                    onChange={(event) => setRegisterNickname(event.target.value)}
                    placeholder="Nick (2-12 znaków, a-z, 0-9, _, .)"
                    required
                  />
                  <p className={`text-xs ${nicknameValidation.isValid ? "text-emerald-600 dark:text-emerald-300" : "text-foreground/68"}`}>
                    {nicknameValidation.message}
                  </p>

                  <Button
                    disabled={submitting || !registerEmailValidation.isValid || !nicknameValidation.isValid || !passwordStrength.isValid}
                    type="submit"
                    className="w-full"
                  >
                    <UserPlus className="mr-2 h-4 w-4" /> {submitting ? "Tworzenie konta..." : "Załóż konto"}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="rounded-xl border border-border/70 bg-muted/55 p-4">
              <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Mail className="h-4 w-4 text-foreground/70" /> Google OAuth
              </p>
              <Button className="w-full" variant="outline" disabled title="Integracja będzie dostępna w kolejnej iteracji.">
                Google (Wkrótce)
              </Button>
              <p className="mt-2 text-xs text-foreground/68">
                Integracja będzie dostępna w kolejnej iteracji.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dlaczego warto</CardTitle>
            <CardDescription>
              Profesjonalny panel budżetowy, który prowadzi do lepszych decyzji finansowych.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {benefitItems.map((item) => (
              <p key={item} className="flex items-start gap-2 text-sm text-foreground/78">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500" />
                <span>{item}</span>
              </p>
            ))}
            <div className="rounded-xl border border-border/70 bg-card/70 p-3 text-xs text-foreground/70">
              <p className="inline-flex items-center gap-2 font-semibold text-foreground/85">
                <AlertCircle className="h-3.5 w-3.5 text-amber-500" /> Nick incognito
              </p>
              <p className="mt-1">
                W aplikacji komunikujemy się po nicku, bez potrzeby podawania imienia i nazwiska.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function KontoSuspenseFallback() {
  return (
    <main className="marketing-shell min-h-screen px-4 py-16">
      <div className="mx-auto flex w-full max-w-3xl justify-center">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 text-sm text-foreground/80">
            Przygotowujemy bezpieczny dostęp do konta...
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function KontoPage() {
  return (
    <Suspense fallback={<KontoSuspenseFallback />}>
      <KontoPageContent />
    </Suspense>
  );
}
