"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarSync,
  PencilLine,
  PiggyBank,
  Scale,
  Sparkles,
  Target,
  TriangleAlert,
  Trash2,
  WandSparkles
} from "lucide-react";
import { apiRequest, money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { toastError, toastSuccess } from "@/lib/toast";

type Category = { id: number; name: string; type: "EXPENSE" | "INCOME" };

type BudgetLimit = {
  id: number;
  categoryId: number;
  categoryName: string;
  limitCents: number;
  spentCents: number;
};

type BudgetResponse = {
  yearMonth: string;
  limits: BudgetLimit[];
};

type Rule = {
  id: number;
  name: string;
  type: "EXPENSE" | "INCOME";
  amountCents: number;
  frequency: "WEEKLY" | "MONTHLY" | "YEARLY";
  nextRunDate: string;
  note?: string | null;
  needsReview: boolean;
  lastRejectedAt?: string | null;
  lastDecisionNote?: string | null;
  category: Category;
};

type ScenarioItem = {
  id: number;
  name: string;
  type: "EXPENSE" | "INCOME";
  amountCents: number;
};

type Scenario = {
  id: number;
  name: string;
  yearMonth: string;
  notes?: string;
  items: ScenarioItem[];
};

const initialMonth = new Date().toISOString().slice(0, 7);

export default function BudgetsPage() {
  const [yearMonth, setYearMonth] = useState(initialMonth);

  const [categories, setCategories] = useState<Category[]>([]);
  const [budget, setBudget] = useState<BudgetResponse | null>(null);
  const [draft, setDraft] = useState<Record<number, string>>({});

  const [rules, setRules] = useState<Rule[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [amount, setAmount] = useState("0");
  const [frequency, setFrequency] = useState<"WEEKLY" | "MONTHLY" | "YEARLY">("MONTHLY");
  const [nextRunDate, setNextRunDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [editCategoryId, setEditCategoryId] = useState<number | "">("");
  const [editAmount, setEditAmount] = useState("0");
  const [editFrequency, setEditFrequency] = useState<"WEEKLY" | "MONTHLY" | "YEARLY">("MONTHLY");
  const [editNextRunDate, setEditNextRunDate] = useState(new Date().toISOString().slice(0, 10));
  const [editNote, setEditNote] = useState("");

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioName, setScenarioName] = useState("");
  const [scenarioNotes, setScenarioNotes] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemType, setItemType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [itemAmount, setItemAmount] = useState("0");

  const expenseCategories = useMemo(
    () => categories.filter((category) => category.type === "EXPENSE"),
    [categories]
  );

  const visibleLimits = useMemo(
    () => (budget?.limits ?? []).filter((limit) => limit.limitCents > 0),
    [budget]
  );

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type]
  );

  const visibleEditCategories = useMemo(
    () => categories.filter((category) => category.type === editType),
    [categories, editType]
  );

  const scenarioTotals = useMemo(
    () =>
      scenarios.map((scenario) => {
        const income = scenario.items
          .filter((item) => item.type === "INCOME")
          .reduce((sum, item) => sum + item.amountCents, 0);
        const expense = scenario.items
          .filter((item) => item.type === "EXPENSE")
          .reduce((sum, item) => sum + item.amountCents, 0);

        return {
          scenarioId: scenario.id,
          balance: income - expense
        };
      }),
    [scenarios]
  );

  async function loadData() {
    try {
      const [categoriesData, budgetData, rulesData, scenariosData] = await Promise.all([
        apiRequest<Category[]>("/categories"),
        apiRequest<BudgetResponse>(`/budgets/${yearMonth}`),
        apiRequest<Rule[]>("/recurring-rules"),
        apiRequest<Scenario[]>(`/scenarios?yearMonth=${yearMonth}`)
      ]);

      setCategories(categoriesData);
      setBudget(budgetData);
      setRules(rulesData);
      setScenarios(scenariosData);

      const nextDraft: Record<number, string> = {};
      for (const category of categoriesData.filter((item) => item.type === "EXPENSE")) {
        const existing = budgetData.limits.find((limit) => limit.categoryId === category.id);
        nextDraft[category.id] = existing ? String(existing.limitCents / 100) : "";
      }
      setDraft(nextDraft);

      const firstCreate = categoriesData.find((category) => category.type === type);
      if (categoryId === "" && firstCreate) {
        setCategoryId(firstCreate.id);
      }
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się pobrać danych planu");
    }
  }

  useEffect(() => {
    void loadData();
  }, [yearMonth]);

  useEffect(() => {
    const first = visibleCategories[0];
    if (!first) {
      setCategoryId("");
      return;
    }

    if (!visibleCategories.some((category) => category.id === categoryId)) {
      setCategoryId(first.id);
    }
  }, [visibleCategories, categoryId]);

  useEffect(() => {
    if (editingRuleId === null) return;

    const first = visibleEditCategories[0];
    if (!first) {
      setEditCategoryId("");
      return;
    }

    if (!visibleEditCategories.some((category) => category.id === editCategoryId)) {
      setEditCategoryId(first.id);
    }
  }, [visibleEditCategories, editCategoryId, editingRuleId]);

  async function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const limits = expenseCategories
        .map((category) => ({
          categoryId: category.id,
          limitCents: Math.round(Number(draft[category.id] || "0") * 100)
        }))
        .filter((limit) => limit.limitCents > 0);

      await apiRequest(`/budgets/${yearMonth}`, {
        method: "POST",
        body: JSON.stringify({ limits })
      });
      toastSuccess("Budżet został zapisany.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać budżetu");
    }
  }

  async function createRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (categoryId === "") return;

    try {
      await apiRequest("/recurring-rules", {
        method: "POST",
        body: JSON.stringify({
          name,
          type,
          categoryId,
          amountCents: Math.round(Number(amount) * 100),
          frequency,
          nextRunDate,
          note: note || undefined
        })
      });
      setName("");
      setAmount("0");
      setNote("");
      toastSuccess("Reguła cykliczna została dodana.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać reguły");
    }
  }

  function startEditRule(rule: Rule) {
    setEditingRuleId(rule.id);
    setEditName(rule.name);
    setEditType(rule.type);
    setEditCategoryId(rule.category.id);
    setEditAmount(String(rule.amountCents / 100));
    setEditFrequency(rule.frequency);
    setEditNextRunDate(rule.nextRunDate.slice(0, 10));
    setEditNote(rule.note ?? "");
  }

  async function updateRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingRuleId === null || editCategoryId === "") return;

    try {
      await apiRequest(`/recurring-rules/${editingRuleId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName,
          type: editType,
          categoryId: editCategoryId,
          amountCents: Math.round(Number(editAmount) * 100),
          frequency: editFrequency,
          nextRunDate: editNextRunDate,
          note: editNote || undefined
        })
      });
      setEditingRuleId(null);
      toastSuccess("Zmiany reguły cyklicznej zapisane.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zaktualizować reguły");
    }
  }

  async function removeRule(ruleId: number) {
    try {
      await apiRequest(`/recurring-rules/${ruleId}`, { method: "DELETE" });
      toastSuccess("Reguła cykliczna została usunięta.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się usunąć reguły");
    }
  }

  async function generate(ruleId: number) {
    try {
      await apiRequest(`/recurring-rules/${ruleId}/generate`, { method: "POST" });
      toastSuccess("Wygenerowano planowane wpisy dla tej reguły.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się wygenerować wpisów");
    }
  }

  async function createScenario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest("/scenarios", {
        method: "POST",
        body: JSON.stringify({
          name: scenarioName,
          yearMonth,
          notes: scenarioNotes || undefined,
          items: itemName
            ? [
                {
                  name: itemName,
                  type: itemType,
                  amountCents: Math.round(Number(itemAmount) * 100)
                }
              ]
            : []
        })
      });

      setScenarioName("");
      setScenarioNotes("");
      setItemName("");
      setItemAmount("0");
      toastSuccess("Scenariusz został utworzony.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się dodać scenariusza");
    }
  }

  return (
    <>
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-teal-600" />
              Plan finansowy (budżet + stałe + scenariusze)
            </CardTitle>
            <Input type="month" value={yearMonth} onChange={(event) => setYearMonth(event.target.value)} className="w-[170px]" />
          </CardHeader>
        </Card>

        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5 text-teal-600" /> Limity miesięczne</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveBudget} className="space-y-3">
                {expenseCategories.map((category) => (
                  <div key={category.id} className="grid gap-2">
                    <label className="text-sm font-medium text-foreground/80">{category.name}</label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={draft[category.id] ?? ""}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          [category.id]: event.target.value
                        }))
                      }
                    />
                  </div>
                ))}
                <Button type="submit" variant="secondary"><PiggyBank className="mr-2 h-4 w-4" /> Zapisz budżet</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Wykonanie budżetu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {visibleLimits.map((limit) => {
                const ratio = limit.limitCents === 0 ? 0 : (limit.spentCents / limit.limitCents) * 100;
                const exceeded = ratio > 100;
                return (
                  <div key={limit.id} className="rounded-xl border border-border bg-card/80 p-3">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{limit.categoryName}</span>
                      <Badge variant={exceeded ? "danger" : "success"}>{exceeded ? "Przekroczono" : `${Math.round(ratio)}%`}</Badge>
                    </div>
                    <Progress value={Math.min(100, Math.round(ratio))} />
                    <p className="mt-2 text-xs text-foreground/70">Wydano {money(limit.spentCents)} z limitu {money(limit.limitCents)}</p>
                  </div>
                );
              })}

              {visibleLimits.length === 0 ? <p className="text-sm text-foreground/70">Brak limitów dla tego miesiąca.</p> : null}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CalendarSync className="h-5 w-5 text-teal-600" /> Dodaj regułę cykliczną</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createRule} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa</label>
                  <Input value={name} onChange={(event) => setName(event.target.value)} required />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Typ</label>
                    <Select value={type} onChange={(event) => setType(event.target.value as "EXPENSE" | "INCOME")}>
                      <option value="EXPENSE">Wydatek</option>
                      <option value="INCOME">Przychód</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
                    <Select
                      value={categoryId === "" ? "" : String(categoryId)}
                      onChange={(event) => setCategoryId(Number(event.target.value))}
                    >
                      {visibleCategories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota</label>
                    <Input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Częstotliwość</label>
                    <Select value={frequency} onChange={(event) => setFrequency(event.target.value as "WEEKLY" | "MONTHLY" | "YEARLY")}>
                      <option value="WEEKLY">Co tydzień</option>
                      <option value="MONTHLY">Co miesiąc</option>
                      <option value="YEARLY">Co rok</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Następna data</label>
                    <Input type="date" value={nextRunDate} onChange={(event) => setNextRunDate(event.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
                  <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
                </div>
                <Button variant="secondary" type="submit">Zapisz regułę</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-cyan-600" /> Aktywne reguły</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {rules.map((rule) => (
                <div key={rule.id} className="rounded-xl border border-border bg-card/80 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="font-medium text-foreground">{rule.name}</p>
                    <div className="flex gap-2">
                      {rule.needsReview ? <Badge variant="warning">Wymaga aktualizacji</Badge> : null}
                      <p className="text-sm text-foreground/70">{rule.frequency}</p>
                    </div>
                  </div>
                  <p className="text-sm text-foreground/70">{rule.category.name} · {money(rule.amountCents)} · {rule.nextRunDate.slice(0, 10)}</p>
                  {rule.needsReview ? (
                    <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      <TriangleAlert className="mr-1 inline h-3.5 w-3.5" />
                      Ostatnio odrzucono tę regułę ({rule.lastRejectedAt?.slice(0, 10) ?? "brak daty"}) i potrzebuje aktualizacji.
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => startEditRule(rule)}>
                      <PencilLine className="mr-1 h-3.5 w-3.5" /> Edytuj
                    </Button>
                    <Button size="sm" onClick={() => generate(rule.id)}>Generuj wpisy</Button>
                    <Button
                      size="sm"
                      className="bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
                      onClick={() => removeRule(rule.id)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Usuń
                    </Button>
                  </div>
                </div>
              ))}
              {rules.length === 0 ? <p className="text-sm text-foreground/70">Brak reguł cyklicznych.</p> : null}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><WandSparkles className="h-5 w-5 text-teal-600" /> Nowy scenariusz</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createScenario} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa scenariusza</label>
                  <Input value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatki</label>
                  <Textarea value={scenarioNotes} onChange={(event) => setScenarioNotes(event.target.value)} />
                </div>
                <div className="rounded-xl border border-border bg-muted/55 p-3">
                  <p className="mb-2 text-sm font-medium text-foreground">Pierwsza pozycja (opcjonalnie)</p>
                  <div className="grid gap-3 md:grid-cols-3">
                    <Input placeholder="Nazwa" value={itemName} onChange={(event) => setItemName(event.target.value)} />
                    <Select value={itemType} onChange={(event) => setItemType(event.target.value as "EXPENSE" | "INCOME") }>
                      <option value="EXPENSE">Wydatek</option>
                      <option value="INCOME">Przychód</option>
                    </Select>
                    <Input type="number" min="0" step="0.01" value={itemAmount} onChange={(event) => setItemAmount(event.target.value)} />
                  </div>
                </div>
                <Button variant="secondary" type="submit">Utwórz scenariusz</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Scale className="h-5 w-5 text-cyan-600" /> Porównanie wariantów</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {scenarios.map((scenario) => {
                const total = scenarioTotals.find((item) => item.scenarioId === scenario.id)?.balance ?? 0;
                return (
                  <div key={scenario.id} className="rounded-xl border border-border bg-card/80 p-3">
                    <div className="mb-1 flex items-center justify-between">
                      <p className="font-medium text-foreground">{scenario.name}</p>
                      <p className="text-sm text-foreground/70">{scenario.items.length} pozycji</p>
                    </div>
                    <p className="text-sm text-foreground/70">Saldo scenariusza: <span className="font-semibold text-foreground">{money(total)}</span></p>
                  </div>
                );
              })}
              {scenarios.length === 0 ? <p className="text-sm text-foreground/70">Brak scenariuszy dla tego miesiąca.</p> : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={editingRuleId !== null}
        onClose={() => setEditingRuleId(null)}
        title="Edytuj regułę cykliczną"
        description="Po zapisaniu reguła zyska status aktualnej."
      >
        <form onSubmit={updateRule} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa</label>
            <Input value={editName} onChange={(event) => setEditName(event.target.value)} required />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Typ</label>
              <Select value={editType} onChange={(event) => setEditType(event.target.value as "EXPENSE" | "INCOME")}>
                <option value="EXPENSE">Wydatek</option>
                <option value="INCOME">Przychód</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
              <Select
                value={editCategoryId === "" ? "" : String(editCategoryId)}
                onChange={(event) => setEditCategoryId(Number(event.target.value))}
              >
                {visibleEditCategories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota</label>
              <Input type="number" min="0" step="0.01" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Częstotliwość</label>
              <Select value={editFrequency} onChange={(event) => setEditFrequency(event.target.value as "WEEKLY" | "MONTHLY" | "YEARLY")}>
                <option value="WEEKLY">Co tydzień</option>
                <option value="MONTHLY">Co miesiąc</option>
                <option value="YEARLY">Co rok</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Następna data</label>
              <Input type="date" value={editNextRunDate} onChange={(event) => setEditNextRunDate(event.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
            <Textarea value={editNote} onChange={(event) => setEditNote(event.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingRuleId(null)}>Anuluj</Button>
            <Button type="submit" variant="secondary">Zapisz zmiany</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
