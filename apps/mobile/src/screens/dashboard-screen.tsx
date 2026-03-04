import { MotiView } from "moti";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { money } from "../api/client";
import { SectionCard } from "../components/section-card";
import type { DashboardSummary } from "../types";

export function DashboardScreen({ summary }: { summary: DashboardSummary | null }) {
  return (
    <View style={styles.wrapper}>
      <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }}>
        <SectionCard title="Wynik miesiąca">
          <Text variant="bodyMedium">Saldo rzeczywiste: {summary ? money(summary.actualBalanceCents) : "-"}</Text>
          <Text variant="bodyMedium">Saldo planowane: {summary ? money(summary.plannedBalanceCents) : "-"}</Text>
          <Text variant="bodySmall">Przychody: {summary ? money(summary.incomeActualCents) : "-"}</Text>
          <Text variant="bodySmall">Wydatki: {summary ? money(summary.expenseActualCents) : "-"}</Text>
        </SectionCard>
      </MotiView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12
  }
});
