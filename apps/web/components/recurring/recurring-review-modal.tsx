"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/components/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toastError, toastSuccess } from "@/lib/toast";

type Category = { id: number; name: string; type: "EXPENSE" | "INCOME" };
type DueRule = {
  id: number;
  name: string;
  type: "EXPENSE" | "INCOME";
  amountCents: number;
  frequency: "WEEKLY" | "MONTHLY" | "YEARLY";
  nextRunDate: string;
  note?: string | null;
  categoryId: number;
};

export function RecurringReviewModal() {
  const [rules, setRules] = useState<DueRule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const current = rules[0] ?? null;

  const [name, setName] = useState("");
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [amount, setAmount] = useState("0");
  const [frequency, setFrequency] = useState<"WEEKLY" | "MONTHLY" | "YEARLY">("MONTHLY");
  const [nextRunDate, setNextRunDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!current) {
      return;
    }
    setName(current.name);
    setType(current.type);
    setCategoryId(current.categoryId);
    setAmount(String(current.amountCents / 100));
    setFrequency(current.frequency);
    setNextRunDate(current.nextRunDate.slice(0, 10));
    setNote(current.note ?? "");
  }, [current]);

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
    void Promise.all([
      apiRequest<DueRule[]>("/recurring-rules/due"),
      apiRequest<Category[]>("/categories")
    ])
      .then(([dueRules, allCategories]) => {
        setCategories(allCategories);
        setRules(dueRules);
        setOpen(dueRules.length > 0);
      })
      .catch((err) => {
        toastError(err instanceof Error ? err.message : "Nie udało się pobrać reguł cyklicznych");
      });
  }, []);

  async function acceptCurrentRule() {
    if (!current || categoryId === "") {
      return;
    }

    try {
      setBusy(true);
      await apiRequest(`/recurring-rules/${current.id}/decision`, {
        method: "POST",
        body: JSON.stringify({
          action: "ACCEPT",
          adjustment: {
            name,
            type,
            categoryId,
            amountCents: Math.round(Number(amount) * 100),
            frequency,
            nextRunDate,
            note: note || null
          }
        })
      });

      setRules((currentRules) => currentRules.slice(1));
      toastSuccess("Reguła została zaakceptowana i dodano wpis.");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zaakceptować reguły");
    } finally {
      setBusy(false);
    }
  }

  async function rejectCurrentRule() {
    if (!current) {
      return;
    }

    try {
      setBusy(true);
      await apiRequest(`/recurring-rules/${current.id}/decision`, {
        method: "POST",
        body: JSON.stringify({
          action: "REJECT",
          note: "Odrzucono w modalu logowania"
        })
      });

      setRules((currentRules) => currentRules.slice(1));
      toastSuccess("Reguła została odrzucona i oznaczona do aktualizacji.");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się odrzucić reguły");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setOpen(rules.length > 0);
  }, [rules.length]);

  if (!current) {
    return null;
  }

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Reguła cykliczna wymaga decyzji"
      description="Dzisiaj przypada termin reguły. Możesz zaakceptować, skorygować warunki albo odrzucić i oznaczyć do aktualizacji."
    >
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa</label>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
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
            <Select value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value))}>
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
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Data wykonania</label>
            <Input type="date" value={nextRunDate} onChange={(event) => setNextRunDate(event.target.value)} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={rejectCurrentRule}
            className="border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            Odrzuć i oznacz do aktualizacji
          </Button>
          <Button variant="secondary" disabled={busy || categoryId === ""} onClick={acceptCurrentRule}>
            Akceptuj i dodaj pozycję
          </Button>
        </div>
      </div>
    </Modal>
  );
}
