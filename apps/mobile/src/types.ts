export type TabKey = "dashboard" | "entries" | "plan" | "settings";

export type Category = {
  id: number;
  name: string;
  type: "EXPENSE" | "INCOME";
};

export type Entry = {
  id: number;
  amountCents: number;
  status: "ACTUAL" | "PLANNED";
  date: string;
  category: Category;
};

export type DashboardSummary = {
  actualBalanceCents: number;
  plannedBalanceCents: number;
  incomeActualCents: number;
  expenseActualCents: number;
};

export type BudgetResponse = {
  limits: Array<{ categoryName: string; limitCents: number; spentCents: number }>;
};

export type WishlistItem = {
  id: number;
  title: string;
  amountCents: number;
  status: "ACTIVE" | "BOUGHT" | "CANCELLED";
};

export type OnboardingStep =
  | "WELCOME"
  | "PIN_SETUP"
  | "PIN_VERIFY"
  | "QUICK_SETUP"
  | "HOW_IT_WORKS"
  | "DONE";

export type OnboardingStatus = {
  completed: boolean;
  step: OnboardingStep;
  completedAt: string | null;
};
