import { useMemo } from "react";
import { View } from "react-native";
import { Button, Modal, Portal, ProgressBar, Text, TextInput } from "react-native-paper";
import type { OnboardingStep } from "../types";

type Props = {
  visible: boolean;
  step: OnboardingStep;
  pin: string;
  setPin: (value: string) => void;
  verifyPin: string;
  setVerifyPin: (value: string) => void;
  incomeAmount: string;
  setIncomeAmount: (value: string) => void;
  monthlyFixed: string;
  setMonthlyFixed: (value: string) => void;
  budgetLimit: string;
  setBudgetLimit: (value: string) => void;
  onStart: () => Promise<void>;
  onLoginWithPin: () => Promise<void>;
  onSetupPin: () => Promise<void>;
  onVerifyPin: () => Promise<void>;
  onQuickSetup: () => Promise<void>;
  onComplete: () => Promise<void>;
  loginOnlyFlow: boolean;
  onBackToGuide: () => void;
  message: string | null;
  error: string | null;
};

const steps: OnboardingStep[] = ["WELCOME", "PIN_SETUP", "PIN_VERIFY", "QUICK_SETUP", "HOW_IT_WORKS", "DONE"];

const labels: Record<OnboardingStep, string> = {
  WELCOME: "Witamy",
  PIN_SETUP: "Ustaw PIN",
  PIN_VERIFY: "Potwierdź PIN",
  QUICK_SETUP: "Szybki setup",
  HOW_IT_WORKS: "Jak korzystać",
  DONE: "Gotowe"
};

export function OnboardingModal(props: Props) {
  const progress = useMemo(() => {
    const index = steps.indexOf(props.step);
    return (index + 1) / steps.length;
  }, [props.step]);

  return (
    <Portal>
      <Modal visible={props.visible} dismissable={false} contentContainerStyle={{ margin: 18 }}>
        <View style={{ backgroundColor: "white", borderRadius: 16, padding: 16, gap: 12 }}>
          <Text variant="labelMedium">Onboarding premium</Text>
          <Text variant="titleMedium">{labels[props.step]}</Text>
          <ProgressBar progress={progress} style={{ borderRadius: 999 }} />

          {props.step === "WELCOME" ? (
            <>
              <Text variant="bodyMedium">W 2-3 minuty skonfigurujemy aplikację i przygotujemy dashboard.</Text>
              <View style={{ gap: 8 }}>
                <Button mode="contained" onPress={props.onStart}>Start przewodnika</Button>
                <Button mode="text" onPress={props.onLoginWithPin}>Mam konto, zaloguj PIN-em</Button>
              </View>
            </>
          ) : null}

          {props.step === "PIN_SETUP" ? (
            <>
              <TextInput label="Ustaw PIN" value={props.pin} onChangeText={props.setPin} mode="outlined" keyboardType="number-pad" />
              <Button mode="contained" onPress={props.onSetupPin}>Zapisz PIN</Button>
            </>
          ) : null}

          {props.step === "PIN_VERIFY" ? (
            <>
              <TextInput label="Potwierdź PIN" value={props.verifyPin} onChangeText={props.setVerifyPin} mode="outlined" keyboardType="number-pad" />
              {props.loginOnlyFlow ? (
                <Button mode="outlined" onPress={props.onBackToGuide}>Wróć do przewodnika</Button>
              ) : null}
              <Button mode="contained" onPress={props.onVerifyPin}>Weryfikuj</Button>
            </>
          ) : null}

          {props.step === "QUICK_SETUP" ? (
            <>
              <TextInput label="Przychód startowy (PLN)" value={props.incomeAmount} onChangeText={props.setIncomeAmount} mode="outlined" keyboardType="decimal-pad" />
              <TextInput label="Stała opłata (PLN)" value={props.monthlyFixed} onChangeText={props.setMonthlyFixed} mode="outlined" keyboardType="decimal-pad" />
              <TextInput label="Budżet startowy (PLN)" value={props.budgetLimit} onChangeText={props.setBudgetLimit} mode="outlined" keyboardType="decimal-pad" />
              <Button mode="contained" onPress={props.onQuickSetup}>Wykonaj szybki setup</Button>
            </>
          ) : null}

          {props.step === "HOW_IT_WORKS" ? (
            <>
              <Text variant="bodySmall">• Dashboard: saldo i podsumowania</Text>
              <Text variant="bodySmall">• Entries: szybkie wpisy</Text>
              <Text variant="bodySmall">• Plan: budżety i wishlista</Text>
              <Text variant="bodySmall">• Settings: PIN i reset onboardingu</Text>
              <Button mode="contained" onPress={props.onComplete}>Zakończ onboarding</Button>
            </>
          ) : null}

          {props.message ? <Text style={{ color: "#0f766e" }}>{props.message}</Text> : null}
          {props.error ? <Text style={{ color: "#dc2626" }}>{props.error}</Text> : null}
        </View>
      </Modal>
    </Portal>
  );
}
