"use client";

import { FormEvent, useMemo, useState } from "react";
import { Gift, PencilLine, ShoppingBag, Trash2 } from "lucide-react";
import { apiRequest, money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toastError, toastSuccess } from "@/lib/toast";
import { useEffect } from "react";

type Category = { id: number; name: string; type: "EXPENSE" | "INCOME" };
type WishlistItem = {
  id: number;
  title: string;
  amountCents: number;
  savedCents: number;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "ACTIVE" | "BOUGHT" | "CANCELLED";
  categoryId?: number | null;
  category?: Category | null;
  targetDate?: string | null;
  imageUrl?: string | null;
  note?: string | null;
};

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("0");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [targetDate, setTargetDate] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [note, setNote] = useState("");
  const [contributions, setContributions] = useState<Record<number, string>>({});

  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("0");
  const [editPriority, setEditPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [editCategoryId, setEditCategoryId] = useState<number | "">("");
  const [editTargetDate, setEditTargetDate] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editStatus, setEditStatus] = useState<"ACTIVE" | "BOUGHT" | "CANCELLED">("ACTIVE");

  const expenseCategories = useMemo(
    () => categories.filter((category) => category.type === "EXPENSE"),
    [categories]
  );

  async function loadData() {
    try {
      const [itemsData, categoriesData] = await Promise.all([
        apiRequest<WishlistItem[]>("/wishlist"),
        apiRequest<Category[]>("/categories")
      ]);
      setItems(itemsData);
      setCategories(categoriesData);

      const nextContributions: Record<number, string> = {};
      for (const item of itemsData) {
        nextContributions[item.id] = contributions[item.id] ?? "";
      }
      setContributions(nextContributions);
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się pobrać wishlisty");
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (expenseCategories.length === 0) {
      setCategoryId("");
      return;
    }

    const first = expenseCategories[0];
    if (!first) {
      return;
    }

    if (!expenseCategories.some((category) => category.id === categoryId)) {
      setCategoryId(first.id);
    }
  }, [expenseCategories, categoryId]);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest("/wishlist", {
        method: "POST",
        body: JSON.stringify({
          title,
          amountCents: Math.round(Number(amount) * 100),
          categoryId: categoryId === "" ? undefined : categoryId,
          priority,
          targetDate: targetDate || undefined,
          imageUrl: imageUrl || undefined,
          note: note || undefined
        })
      });
      setTitle("");
      setAmount("0");
      setTargetDate("");
      setImageUrl("");
      setNote("");
      toastSuccess("Nowe życzenie zostało dodane do listy.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się dodać pozycji");
    }
  }

  function startEdit(item: WishlistItem) {
    setEditingItemId(item.id);
    setEditTitle(item.title);
    setEditAmount(String(item.amountCents / 100));
    setEditPriority(item.priority);
    setEditCategoryId(item.categoryId ?? "");
    setEditTargetDate(item.targetDate?.slice(0, 10) ?? "");
    setEditImageUrl(item.imageUrl ?? "");
    setEditNote(item.note ?? "");
    setEditStatus(item.status);
  }

  async function updateItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingItemId === null) return;

    try {
      await apiRequest(`/wishlist/${editingItemId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editTitle,
          amountCents: Math.round(Number(editAmount) * 100),
          categoryId: editCategoryId === "" ? null : editCategoryId,
          priority: editPriority,
          status: editStatus,
          targetDate: editTargetDate || null,
          imageUrl: editImageUrl || null,
          note: editNote || undefined
        })
      });
      setEditingItemId(null);
      toastSuccess("Zmiany pozycji wishlisty zostały zapisane.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zaktualizować pozycji");
    }
  }

  async function removeItem(id: number) {
    try {
      await apiRequest(`/wishlist/${id}`, {
        method: "DELETE"
      });
      toastSuccess("Pozycja wishlisty została usunięta.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się usunąć pozycji");
    }
  }

  async function addContribution(item: WishlistItem) {
    try {
      const raw = contributions[item.id] || "0";
      const amountCents = Math.round(Number(raw) * 100);
      if (amountCents <= 0) {
        toastError("Podaj dodatnią kwotę wpłaty.");
        return;
      }

      await apiRequest(`/wishlist/${item.id}/contributions`, {
        method: "POST",
        body: JSON.stringify({ amountCents })
      });
      setContributions((current) => ({ ...current, [item.id]: "" }));
      toastSuccess("Wpłata została zaksięgowana.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się dodać wpłaty");
    }
  }

  async function markBought(id: number) {
    try {
      await apiRequest(`/wishlist/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "BOUGHT" })
      });
      toastSuccess("Pozycja została oznaczona jako kupiona.");
      await loadData();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Nie udało się zaktualizować pozycji");
    }
  }

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Gift className="h-5 w-5 text-teal-600" /> Dodaj cel zakupowy</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createItem} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa</label>
                <Input value={title} onChange={(event) => setTitle(event.target.value)} required />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota celu</label>
                  <Input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Priorytet</label>
                  <Select value={priority} onChange={(event) => setPriority(event.target.value as "LOW" | "MEDIUM" | "HIGH")}>
                    <option value="LOW">Niski</option>
                    <option value="MEDIUM">Średni</option>
                    <option value="HIGH">Wysoki</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
                  <Select value={categoryId} onChange={(event) => setCategoryId(event.target.value === "" ? "" : Number(event.target.value))}>
                    <option value="">Brak</option>
                    {expenseCategories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Docelowa data</label>
                  <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">URL zdjęcia</label>
                  <Input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
                <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
              <Button variant="secondary" type="submit">Dodaj do wishlisty</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShoppingBag className="h-5 w-5 text-cyan-600" /> Pozycje wishlisty</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((item) => {
              const progress = item.amountCents === 0 ? 0 : Math.round((item.savedCents / item.amountCents) * 100);
              return (
                <div key={item.id} className="rounded-xl border border-border bg-card/80 p-3">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div className="flex gap-3">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-16 w-16 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">{item.title}</p>
                        <p className="text-sm text-foreground/70">
                          {item.category?.name ?? "Bez kategorii"} · Priorytet: {item.priority}
                        </p>
                        <p className="text-sm text-foreground/70">
                          {money(item.savedCents)} / {money(item.amountCents)}
                        </p>
                      </div>
                    </div>
                    <Badge variant={item.status === "BOUGHT" ? "success" : item.status === "CANCELLED" ? "danger" : "accent"}>
                      {item.status}
                    </Badge>
                  </div>

                  <Progress value={Math.min(100, progress)} />

                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.status !== "BOUGHT" ? (
                      <>
                        <Input
                          className="w-36"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Wpłata PLN"
                          value={contributions[item.id] ?? ""}
                          onChange={(event) =>
                            setContributions((current) => ({
                              ...current,
                              [item.id]: event.target.value
                            }))
                          }
                        />
                        <Button size="sm" variant="secondary" onClick={() => addContribution(item)}>Dodaj wpłatę</Button>
                        <Button size="sm" onClick={() => markBought(item.id)}>Oznacz jako kupione</Button>
                      </>
                    ) : null}
                    <Button size="sm" variant="outline" onClick={() => startEdit(item)}>
                      <PencilLine className="mr-1 h-3.5 w-3.5" /> Edytuj
                    </Button>
                    <Button
                      size="sm"
                      className="bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-700 dark:hover:bg-rose-600"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Usuń
                    </Button>
                  </div>
                </div>
              );
            })}
            {items.length === 0 ? <p className="text-sm text-foreground/70">Wishlist jest pusta.</p> : null}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={editingItemId !== null}
        onClose={() => setEditingItemId(null)}
        title="Edytuj pozycję wishlisty"
        description="Możesz zmienić cel, kategorię, status oraz URL zdjęcia."
      >
        <form onSubmit={updateItem} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Nazwa</label>
            <Input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} required />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kwota celu</label>
              <Input type="number" min="0" step="0.01" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Priorytet</label>
              <Select value={editPriority} onChange={(event) => setEditPriority(event.target.value as "LOW" | "MEDIUM" | "HIGH")}>
                <option value="LOW">Niski</option>
                <option value="MEDIUM">Średni</option>
                <option value="HIGH">Wysoki</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Status</label>
              <Select value={editStatus} onChange={(event) => setEditStatus(event.target.value as "ACTIVE" | "BOUGHT" | "CANCELLED")}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="BOUGHT">BOUGHT</option>
                <option value="CANCELLED">CANCELLED</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Kategoria</label>
              <Select value={editCategoryId} onChange={(event) => setEditCategoryId(event.target.value === "" ? "" : Number(event.target.value))}>
                <option value="">Brak</option>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Docelowa data</label>
              <Input type="date" value={editTargetDate} onChange={(event) => setEditTargetDate(event.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">URL zdjęcia</label>
            <Input value={editImageUrl} onChange={(event) => setEditImageUrl(event.target.value)} placeholder="https://..." />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">Notatka</label>
            <Textarea value={editNote} onChange={(event) => setEditNote(event.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingItemId(null)}>Anuluj</Button>
            <Button type="submit" variant="secondary">Zapisz zmiany</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
