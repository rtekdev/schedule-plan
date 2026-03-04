"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { PencilLine, PlusCircle, ReceiptText, Tags, Trash2 } from "lucide-react";
import { apiRequest, money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { toastError, toastSuccess } from "@/lib/toast";

type Category = { id: number; name: string; type: "EXPENSE" | "INCOME" };
type Entry = {
  id: number;
  type: "EXPENSE" | "INCOME";
  status: "ACTUAL" | "PLANNED";
  amountCents: number;
  date: string;
  note?: string;
  category: Category;
};

const initialMonth = new Date().toISOString().slice(0, 7);

export default function EntriesPage() {
  const [yearMonth, setYearMonth] = useState(initialMonth);
  const [categories, setCategories] = useState<Category[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);

  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [status, setStatus] = useState<"ACTUAL" | "PLANNED">("ACTUAL");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [amount, setAmount] = useState("0");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  const [categoryName, setCategoryName] = useState("");
  const [categoryType, setCategoryType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);

  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [editType, setEditType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [editStatus, setEditStatus] = useState<"ACTUAL" | "PLANNED">("ACTUAL");
  const [editCategoryId, setEditCategoryId] = useState<number | "">("");
  const [editAmount, setEditAmount] = useState("0");
  const [editDate, setEditDate] = useState(new Date().toISOString().slice(0, 10));
  const [editNote, setEditNote] = useState("");

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type]
  );
  const visibleEditCategories = useMemo(
    () => categories.filter((category) => category.type === editType),
    [categories, editType]
  );

  async function loadData() {
    try {
      const [categoriesData, entriesData] = await Promise.all([
        apiRequest<Category[]>("/categories"),
        apiRequest<Entry[]>(`/entries?yearMonth=${yearMonth}`)
      ]);
      setCategories(categoriesData);
      setEntries(entriesData);
      if (categoriesData.length > 0 && categoryId === "") {
        const first = categoriesData.find((category) => category.type === type);
        if (first) {
          setCategoryId(first.id);
        }
      }
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się pobrać danych");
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
    if (editingEntryId === null) {
      return;
    }

    const first = visibleEditCategories[0];
    if (!first) {
      setEditCategoryId("");
      return;
    }

    if (!visibleEditCategories.some((category) => category.id === editCategoryId)) {
      setEditCategoryId(first.id);
    }
  }, [visibleEditCategories, editCategoryId, editingEntryId]);

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (categoryId === "") {
      toastError("Wybierz kategorię");
      return;
    }

    try {
      await apiRequest("/entries", {
        method: "POST",
        body: JSON.stringify({
          categoryId,
          type,
          status,
          amountCents: Math.round(Number(amount) * 100),
          date,
          note: note || undefined
        })
      });
      setAmount("0");
      setNote("");
      toastSuccess("Nowy wpis został zapisany i od razu widzisz go na liście.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać wpisu");
    }
  }

  function startEditingEntry(entry: Entry) {
    setEditingEntryId(entry.id);
    setEditType(entry.type);
    setEditStatus(entry.status);
    setEditCategoryId(entry.category.id);
    setEditAmount(String(entry.amountCents / 100));
    setEditDate(entry.date.slice(0, 10));
    setEditNote(entry.note ?? "");
  }

  async function updateEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingEntryId === null || editCategoryId === "") {
      return;
    }

    try {
      await apiRequest(`/entries/${editingEntryId}`, {
        method: "PATCH",
        body: JSON.stringify({
          categoryId: editCategoryId,
          type: editType,
          status: editStatus,
          amountCents: Math.round(Number(editAmount) * 100),
          date: editDate,
          note: editNote || undefined
        })
      });

      setEditingEntryId(null);
      toastSuccess("Zmiany zapisane. Wpis został pomyślnie zaktualizowany.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zaktualizować wpisu");
    }
  }

  async function deleteEntry(id: number) {
    try {
      await apiRequest(`/entries/${id}`, { method: "DELETE" });
      toastSuccess("Wpis usunięto z rejestru.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się usunąć wpisu");
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const payload = { name: categoryName.trim(), type: categoryType };
      if (!payload.name) {
        toastError("Podaj nazwę kategorii");
        return;
      }

      if (editingCategoryId === null) {
        await apiRequest("/categories", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        toastSuccess("Kategoria została dodana i jest gotowa do użycia.");
      } else {
        await apiRequest(`/categories/${editingCategoryId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        toastSuccess("Zmiany kategorii zostały zapisane.");
      }

      setCategoryName("");
      setCategoryType("EXPENSE");
      setEditingCategoryId(null);
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zapisać kategorii");
    }
  }

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setCategoryName(category.name);
    setCategoryType(category.type);
  }

  async function removeCategory(id: number) {
    try {
      await apiRequest(`/categories/${id}`, { method: "DELETE" });
      toastSuccess("Kategoria została usunięta.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się usunąć kategorii");
    }
  }

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><PlusCircle className="h-5 w-5 text-teal-600" /> Dodaj wpis finansowy</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createEntry} className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Typ</label>
                  <Select value={type} onChange={(event) => setType(event.target.value as "EXPENSE" | "INCOME")}>
                    <option value="EXPENSE">Wydatek</option>
                    <option value="INCOME">Przychód</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Status</label>
                  <Select value={status} onChange={(event) => setStatus(event.target.value as "ACTUAL" | "PLANNED")}>
                    <option value="ACTUAL">Rzeczywisty</option>
                    <option value="PLANNED">Planowany</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
                <Select value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value))}>
                  {visibleCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota (PLN)</label>
                  <Input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Data</label>
                  <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
                <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </div>

              <Button type="submit" variant="secondary">Zapisz wpis</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Tags className="h-5 w-5 text-cyan-600" /> Kategorie (CRUD)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={saveCategory} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa kategorii</label>
                <Input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Np. Edukacja" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Typ</label>
                <Select value={categoryType} onChange={(event) => setCategoryType(event.target.value as "EXPENSE" | "INCOME")}>
                  <option value="EXPENSE">Wydatek</option>
                  <option value="INCOME">Przychód</option>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="secondary">{editingCategoryId === null ? "Dodaj kategorię" : "Zapisz kategorię"}</Button>
                {editingCategoryId !== null ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setCategoryName("");
                      setCategoryType("EXPENSE");
                    }}
                  >
                    Anuluj edycję
                  </Button>
                ) : null}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/65 text-foreground/70">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Nazwa</th>
                    <th className="px-3 py-2 text-left font-medium">Typ</th>
                    <th className="px-3 py-2 text-right font-medium">Akcje</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id} className="border-t border-border/70 bg-card/70">
                      <td className="px-3 py-2">{category.name}</td>
                      <td className="px-3 py-2">
                        <Badge variant={category.type === "EXPENSE" ? "warning" : "success"}>{category.type}</Badge>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => startEditingCategory(category)}>Edytuj</Button>
                          <Button
                            size="sm"
                            className="bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
                            onClick={() => removeCategory(category.id)}
                          >
                            Usuń
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-8 text-center text-foreground/70">Brak kategorii.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <CardTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-cyan-600" /> Historia wpisów</CardTitle>
          <Input type="month" value={yearMonth} onChange={(event) => setYearMonth(event.target.value)} className="w-[170px]" />
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/65 text-foreground/70">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Data</th>
                  <th className="px-3 py-2 text-left font-medium">Kategoria</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-left font-medium">Kwota</th>
                  <th className="px-3 py-2 text-right font-medium">Akcje</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t border-border/70 bg-card/70">
                    <td className="px-3 py-2">{entry.date.slice(0, 10)}</td>
                    <td className="px-3 py-2">{entry.category.name}</td>
                    <td className="px-3 py-2">
                      <Badge variant={entry.status === "ACTUAL" ? "success" : "warning"}>{entry.status}</Badge>
                    </td>
                    <td className="px-3 py-2 font-medium">{money(entry.amountCents)}</td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => startEditingEntry(entry)}>
                          <PencilLine className="mr-1 h-3.5 w-3.5" /> Edytuj
                        </Button>
                        <Button
                          size="sm"
                          className="bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
                          onClick={() => deleteEntry(entry.id)}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Usuń
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-foreground/70">Brak wpisów w tym miesiącu.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={editingEntryId !== null}
        onClose={() => setEditingEntryId(null)}
        title="Edytuj wpis"
        description="Zmień wartości i zapisz, aby zaktualizować wcześniej dodany wpis."
      >
        <form onSubmit={updateEntry} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Typ</label>
              <Select value={editType} onChange={(event) => setEditType(event.target.value as "EXPENSE" | "INCOME")}>
                <option value="EXPENSE">Wydatek</option>
                <option value="INCOME">Przychód</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Status</label>
              <Select value={editStatus} onChange={(event) => setEditStatus(event.target.value as "ACTUAL" | "PLANNED")}>
                <option value="ACTUAL">Rzeczywisty</option>
                <option value="PLANNED">Planowany</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
            <Select value={editCategoryId} onChange={(event) => setEditCategoryId(Number(event.target.value))}>
              {visibleEditCategories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </Select>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota (PLN)</label>
              <Input type="number" min="0" step="0.01" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Data</label>
              <Input type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
            <Textarea value={editNote} onChange={(event) => setEditNote(event.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingEntryId(null)}>Anuluj</Button>
            <Button type="submit" variant="secondary">Zapisz zmiany</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
