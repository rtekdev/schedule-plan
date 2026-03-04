"use client";

import { Download } from "lucide-react";
import type { MonthlyReportData } from "@schedule/shared";
import { apiRequest, getAccessToken, money, refreshAccessToken } from "@/components/api";
import { Button } from "@/components/ui/button";
import { toastError, toastInfo, toastSuccess } from "@/lib/toast";

type Props = {
  yearMonth: string;
};

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function ReportDownloadButton({ yearMonth }: Props) {
  async function download() {
    try {
      let token = getAccessToken();
      if (!token) {
        token = await refreshAccessToken();
      }
      if (!token) {
        throw new Error("Sesja wygasła. Zaloguj się ponownie.");
      }

      const response = await fetch(`${apiBase}/reports/monthly/${yearMonth}/pdf`, {
        method: "GET",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        const refreshed = await refreshAccessToken();
        if (!refreshed) {
          throw new Error("Sesja wygasła. Zaloguj się ponownie.");
        }

        const retried = await fetch(`${apiBase}/reports/monthly/${yearMonth}/pdf`, {
          method: "GET",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${refreshed}`
          }
        });

        if (!retried.ok) {
          throw new Error(`Server PDF unavailable (${retried.status})`);
        }

        const blob = await retried.blob();
        triggerDownload(blob, `raport-${yearMonth}.pdf`);
        toastSuccess("Raport PDF został pobrany.");
        return;
      }

      if (!response.ok) {
        throw new Error(`Server PDF unavailable (${response.status})`);
      }

      const blob = await response.blob();
      triggerDownload(blob, `raport-${yearMonth}.pdf`);
      toastSuccess("Raport PDF został pobrany.");
      return;
    } catch {
      toastInfo("Serwerowy PDF niedostępny. Przełączam na fallback klientowy...");
    }

    try {
      const data = await apiRequest<MonthlyReportData>(`/reports/monthly/${yearMonth}/data`);
      const [{ jsPDF }, autoTableModule] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
      const autoTable = (autoTableModule as unknown as { default: (doc: unknown, options: unknown) => void }).default;

      const doc = new jsPDF({ unit: "pt", format: "a4" });
      doc.setFontSize(16);
      doc.text(`Raport miesięczny ${yearMonth}`, 40, 46);
      doc.setFontSize(10);
      doc.text(`Wygenerowano: ${new Date(data.generatedAt).toLocaleString("pl-PL")}`, 40, 62);

      autoTable(doc, {
        startY: 84,
        head: [["KPI", "Wartość"]],
        body: [
          ["Przychód actual", money(data.totals.incomeActualCents)],
          ["Wydatek actual", money(data.totals.expenseActualCents)],
          ["Saldo actual", money(data.totals.balanceActualCents)],
          ["Przychód planned", money(data.totals.incomePlannedCents)],
          ["Wydatek planned", money(data.totals.expensePlannedCents)],
          ["Saldo planned", money(data.totals.balancePlannedCents)]
        ]
      });

      autoTable(doc, {
        startY: (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
          ? ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16)
          : 220,
        head: [["Top kategorie", "Actual"]],
        body: data.topExpenseCategories.map((item) => [item.categoryName, money(item.actualExpenseCents)])
      });

      autoTable(doc, {
        startY: (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
          ? ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16)
          : 340,
        head: [["Insight", "Score"]],
        body: data.insights.map((insight) => [insight.title, `${insight.score}/100`])
      });

      doc.addPage();
      autoTable(doc, {
        startY: 40,
        head: [["Data", "Kategoria", "Typ", "Status", "Kwota", "Notatka"]],
        body: data.keyEntries.map((entry) => [
          entry.date,
          entry.categoryName,
          entry.type,
          entry.status,
          money(entry.amountCents),
          entry.note ?? ""
        ])
      });

      const blob = doc.output("blob");
      triggerDownload(blob, `raport-${yearMonth}.pdf`);
      toastSuccess("Raport wygenerowany lokalnie i pobrany.");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Nie udało się wygenerować raportu.");
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={() => void download()}>
      <Download className="mr-1 h-4 w-4" />
      Pobierz raport PDF
    </Button>
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
