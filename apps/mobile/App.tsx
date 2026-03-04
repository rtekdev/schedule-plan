import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Image, SafeAreaView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BottomNavigation, PaperProvider, Snackbar, Text } from "react-native-paper";
import { apiRequest } from "./src/api/client";
import { EntriesScreen } from "./src/screens/entries-screen";
import { DashboardScreen } from "./src/screens/dashboard-screen";
import { PlanScreen } from "./src/screens/plan-screen";
import { SettingsScreen } from "./src/screens/settings-screen";
import { OnboardingModal } from "./src/onboarding/onboarding-modal";
import { premiumTheme } from "./src/theme/theme";
import { APP_NAME, APP_TAGLINE } from "./src/config/brand";
import type {
  BudgetResponse,
  Category,
  DashboardSummary,
  Entry,
  OnboardingStatus,
  OnboardingStep,
  WishlistItem
} from "./src/types";

const monthValue = new Date().toISOString().slice(0, 7);

export default function App() {
  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: "dashboard", title: "Dashboard", focusedIcon: "view-dashboard" },
    { key: "entries", title: "Entries", focusedIcon: "playlist-edit" },
    { key: "plan", title: "Plan", focusedIcon: "chart-areaspline" },
    { key: "settings", title: "Settings", focusedIcon: "cog" }
  ]);

  const [token, setToken] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);

  const [entryType, setEntryType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [entryStatus, setEntryStatus] = useState<"ACTUAL" | "PLANNED">("ACTUAL");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [entryAmount, setEntryAmount] = useState("0");

  const [planMonth] = useState(monthValue);
  const [budget, setBudget] = useState<BudgetResponse | null>(null);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);

  const [pin, setPin] = useState("");
  const [verifyPin, setVerifyPin] = useState("");
  const [themePreference, setThemePreference] = useState<"LIGHT" | "DARK" | "SYSTEM">("SYSTEM");

  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>("WELCOME");
  const [loginOnlyFlow, setLoginOnlyFlow] = useState(false);
  const [incomeAmount, setIncomeAmount] = useState("5500");
  const [monthlyFixed, setMonthlyFixed] = useState("1200");
  const [budgetLimit, setBudgetLimit] = useState("1800");

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === entryType),
    [categories, entryType]
  );

  async function setServerStep(step: OnboardingStep) {
    if (!token) {
      setOnboardingStep(step);
      return;
    }

    await apiRequest("/onboarding/step", token, {
      method: "PATCH",
      body: JSON.stringify({ step })
    });
    setOnboardingStep(step);
  }

  async function bootstrap() {
    try {
      setError(null);
      const auth = await apiRequest<{ configured: boolean }>("/auth/status");
      setConfigured(auth.configured);
      const saved = await AsyncStorage.getItem("schedule-token");
      if (saved) {
        setToken(saved);
        const [onboarding, settings] = await Promise.all([
          apiRequest<OnboardingStatus>("/onboarding/status", saved),
          apiRequest<{ themePreference: "LIGHT" | "DARK" | "SYSTEM" | null }>("/user-settings", saved)
        ]);
        if (settings.themePreference) {
          setThemePreference(settings.themePreference);
        }
        if (onboarding.completed) {
          setOnboardingVisible(false);
        } else {
          setOnboardingStep(onboarding.step);
          setOnboardingVisible(true);
        }
        return;
      }

      setOnboardingVisible(true);
      setOnboardingStep(auth.configured ? "PIN_VERIFY" : "WELCOME");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd inicjalizacji aplikacji");
      setOnboardingVisible(true);
    }
  }

  async function loadDashboardData(activeToken: string) {
    const [summaryData, categoryData, entriesData] = await Promise.all([
      apiRequest<DashboardSummary>(`/dashboard/summary?yearMonth=${monthValue}`, activeToken),
      apiRequest<Category[]>("/categories", activeToken),
      apiRequest<Entry[]>(`/entries?yearMonth=${monthValue}`, activeToken)
    ]);
    setSummary(summaryData);
    setCategories(categoryData);
    setEntries(entriesData);

    if (!categoryId) {
      const first = categoryData.find((category) => category.type === entryType);
      if (first) setCategoryId(first.id);
    }
  }

  async function loadPlanData(activeToken: string) {
    const [budgetData, wishlistData] = await Promise.all([
      apiRequest<BudgetResponse>(`/budgets/${planMonth}`, activeToken),
      apiRequest<WishlistItem[]>("/wishlist", activeToken)
    ]);

    setBudget(budgetData);
    setWishlist(wishlistData);
  }

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!token) return;

    const run = async () => {
      try {
        await Promise.all([loadDashboardData(token), loadPlanData(token)]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Błąd pobierania danych");
      }
    };

    void run();
  }, [token]);

  useEffect(() => {
    const first = visibleCategories[0];
    if (first && !visibleCategories.some((item) => item.id === categoryId)) {
      setCategoryId(first.id);
    }
  }, [visibleCategories, categoryId]);

  async function addEntry() {
    if (!token || !categoryId) return;
    try {
      setError(null);
      await apiRequest(
        "/entries",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            categoryId,
            type: entryType,
            status: entryStatus,
            amountCents: Math.round(Number(entryAmount) * 100),
            date: new Date().toISOString().slice(0, 10)
          })
        }
      );
      setEntryAmount("0");
      await loadDashboardData(token);
      setMessage("Wpis dodany");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd zapisu wpisu");
    }
  }

  async function setupPin() {
    try {
      setError(null);
      await apiRequest("/auth/pin/setup", undefined, {
        method: "POST",
        body: JSON.stringify({ pin })
      });
      setConfigured(true);
      setPin("");
      setMessage("PIN został ustawiony");
      await setServerStep("PIN_SETUP");
      setOnboardingStep("PIN_VERIFY");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się ustawić PIN");
    }
  }

  async function verifyPinAction() {
    try {
      setError(null);
      const result = await apiRequest<{ token: string }>("/auth/pin/verify", undefined, {
        method: "POST",
        body: JSON.stringify({ pin: verifyPin })
      });

      await AsyncStorage.setItem("schedule-token", result.token);
      setToken(result.token);
      setVerifyPin("");
      setMessage("PIN zweryfikowany");
      if (loginOnlyFlow) {
        setOnboardingVisible(false);
        setLoginOnlyFlow(false);
        return;
      }
      setOnboardingStep("QUICK_SETUP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Niepoprawny PIN");
    }
  }

  async function quickSetup() {
    if (!token) return;
    try {
      setError(null);
      const allCategories = await apiRequest<Category[]>("/categories", token);
      const incomeCategory = allCategories.find((category) => category.type === "INCOME");
      const expenseCategory = allCategories.find((category) => category.type === "EXPENSE");

      if (!incomeCategory || !expenseCategory) {
        throw new Error("Brak kategorii do setupu");
      }

      const today = new Date().toISOString().slice(0, 10);
      const yearMonth = new Date().toISOString().slice(0, 7);

      await apiRequest("/entries", token, {
        method: "POST",
        body: JSON.stringify({
          categoryId: incomeCategory.id,
          type: "INCOME",
          status: "ACTUAL",
          amountCents: Math.round(Number(incomeAmount) * 100),
          date: today,
          note: "Onboarding"
        })
      });

      await apiRequest("/recurring-rules", token, {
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

      await apiRequest(`/budgets/${yearMonth}`, token, {
        method: "POST",
        body: JSON.stringify({
          limits: [{ categoryId: expenseCategory.id, limitCents: Math.round(Number(budgetLimit) * 100) }]
        })
      });

      await setServerStep("HOW_IT_WORKS");
      setOnboardingStep("HOW_IT_WORKS");
      await Promise.all([loadDashboardData(token), loadPlanData(token)]);
      setMessage("Szybki setup zakończony");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd quick setup");
    }
  }

  async function completeOnboarding() {
    if (!token) return;
    try {
      setError(null);
      await apiRequest("/onboarding/complete", token, { method: "POST" });
      setOnboardingVisible(false);
      setOnboardingStep("DONE");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zakończyć onboardingu");
    }
  }

  async function saveTheme() {
    if (!token) return;
    try {
      setError(null);
      await apiRequest("/user-settings", token, {
        method: "PATCH",
        body: JSON.stringify({ themePreference })
      });
      setMessage("Zapisano preferencję motywu");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd zapisu motywu");
    }
  }

  async function restartOnboarding() {
    if (!token) return;
    try {
      setError(null);
      await apiRequest("/onboarding/step", token, {
        method: "PATCH",
        body: JSON.stringify({ step: "WELCOME" })
      });
      setOnboardingStep("WELCOME");
      setOnboardingVisible(true);
      setMessage("Onboarding uruchomiony ponownie");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zrestartować onboarding");
    }
  }

  async function startOnboarding() {
    setLoginOnlyFlow(false);
    await setServerStep(configured ? "PIN_VERIFY" : "PIN_SETUP");
    setOnboardingStep(configured ? "PIN_VERIFY" : "PIN_SETUP");
  }

  async function loginWithPinFromOnboarding() {
    setLoginOnlyFlow(true);
    setMessage("Masz konto? Zaloguj się PIN-em, a przewodnik zamknie się po weryfikacji.");
    setOnboardingStep("PIN_VERIFY");
  }

  function backToGuide() {
    setLoginOnlyFlow(false);
    setMessage(null);
    setOnboardingStep(configured ? "PIN_VERIFY" : "PIN_SETUP");
  }

  const renderScene = BottomNavigation.SceneMap({
    dashboard: () => <DashboardScreen summary={summary} />,
    entries: () => (
      <EntriesScreen
        categories={categories}
        entries={entries}
        entryType={entryType}
        setEntryType={setEntryType}
        entryStatus={entryStatus}
        setEntryStatus={setEntryStatus}
        categoryId={categoryId}
        setCategoryId={setCategoryId}
        entryAmount={entryAmount}
        setEntryAmount={setEntryAmount}
        onAddEntry={addEntry}
      />
    ),
    plan: () => <PlanScreen budget={budget} wishlist={wishlist} />,
    settings: () => (
      <SettingsScreen
        pin={pin}
        setPin={setPin}
        verifyPin={verifyPin}
        setVerifyPin={setVerifyPin}
        themePreference={themePreference}
        setThemePreference={setThemePreference}
        onSetupPin={setupPin}
        onVerifyPin={verifyPinAction}
        onSaveTheme={saveTheme}
        onRestartOnboarding={restartOnboarding}
      />
    )
  });

  return (
    <PaperProvider theme={premiumTheme}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Image source={require("./assets/icon.png")} style={styles.brandIcon} resizeMode="cover" />
            </View>
            <Text variant="headlineSmall" style={styles.title}>{APP_NAME}</Text>
          </View>
          <Text variant="bodySmall" style={styles.subtitle}>{APP_TAGLINE}</Text>
        </View>

        <BottomNavigation
          navigationState={{ index, routes }}
          onIndexChange={setIndex}
          renderScene={renderScene}
          sceneAnimationEnabled
          barStyle={{ backgroundColor: "#ffffff" }}
          activeColor="#0f766e"
          renderIcon={({ route, focused, color }) => (
            <MaterialCommunityIcons
              name={route.focusedIcon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={22}
              color={focused ? color : "#64748b"}
            />
          )}
        />

        <OnboardingModal
          visible={onboardingVisible}
          step={onboardingStep}
          pin={pin}
          setPin={setPin}
          verifyPin={verifyPin}
          setVerifyPin={setVerifyPin}
          incomeAmount={incomeAmount}
          setIncomeAmount={setIncomeAmount}
          monthlyFixed={monthlyFixed}
          setMonthlyFixed={setMonthlyFixed}
          budgetLimit={budgetLimit}
          setBudgetLimit={setBudgetLimit}
          onStart={startOnboarding}
          onLoginWithPin={loginWithPinFromOnboarding}
          onSetupPin={setupPin}
          onVerifyPin={verifyPinAction}
          onQuickSetup={quickSetup}
          onComplete={completeOnboarding}
          loginOnlyFlow={loginOnlyFlow}
          onBackToGuide={backToGuide}
          message={message}
          error={error}
        />

        <Snackbar visible={Boolean(error)} onDismiss={() => setError(null)} duration={4000}>
          {error}
        </Snackbar>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage(null)} duration={2500}>
          {message}
        </Snackbar>
      </SafeAreaView>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f4f7fb"
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  brandBadge: {
    height: 32,
    width: 32,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#ffffff"
  },
  brandIcon: {
    width: "100%",
    height: "100%"
  },
  title: {
    color: "#0f172a",
    fontWeight: "700"
  },
  subtitle: {
    color: "#64748b"
  }
});
