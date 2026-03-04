export type OnboardingStepId =
  | "WELCOME"
  | "ACCOUNT_SETUP"
  | "QUICK_SETUP"
  | "HOW_IT_WORKS"
  | "DONE";

export const onboardingOrder: OnboardingStepId[] = [
  "WELCOME",
  "ACCOUNT_SETUP",
  "QUICK_SETUP",
  "HOW_IT_WORKS",
  "DONE"
];

export const onboardingLabels: Record<OnboardingStepId, string> = {
  WELCOME: "Witaj",
  ACCOUNT_SETUP: "Utwórz konto",
  QUICK_SETUP: "Szybki setup",
  HOW_IT_WORKS: "Jak to działa",
  DONE: "Gotowe"
};

export const checklist = [
  "Konto i logowanie zostały aktywowane",
  "Masz przynajmniej jeden przychód",
  "Masz przynajmniej jedną opłatę stałą",
  "Masz ustawiony pierwszy budżet"
] as const;
