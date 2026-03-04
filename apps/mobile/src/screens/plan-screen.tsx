import { StyleSheet, View } from "react-native";
import { ProgressBar, Text } from "react-native-paper";
import { money } from "../api/client";
import { SectionCard } from "../components/section-card";
import type { BudgetResponse, WishlistItem } from "../types";

export function PlanScreen({ budget, wishlist }: { budget: BudgetResponse | null; wishlist: WishlistItem[] }) {
  return (
    <View style={styles.wrapper}>
      <SectionCard title="Budżet i realizacja">
        {(budget?.limits ?? []).slice(0, 5).map((limit) => {
          const ratio = limit.limitCents === 0 ? 0 : Math.min(1, limit.spentCents / limit.limitCents);
          return (
            <View key={limit.categoryName} style={styles.item}>
              <Text variant="bodySmall">{limit.categoryName}</Text>
              <ProgressBar progress={ratio} style={styles.progress} />
              <Text variant="labelSmall">{money(limit.spentCents)} / {money(limit.limitCents)}</Text>
            </View>
          );
        })}
      </SectionCard>

      <SectionCard title="Wishlist">
        {wishlist.slice(0, 6).map((item) => (
          <View key={item.id} style={styles.row}>
            <Text variant="bodySmall">{item.title}</Text>
            <Text variant="labelSmall">{item.status}</Text>
          </View>
        ))}
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  item: { gap: 6, marginBottom: 10 },
  progress: { borderRadius: 999, height: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    paddingVertical: 8
  }
});
