import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Button, SegmentedButtons, Text, TextInput } from "react-native-paper";
import { money } from "../api/client";
import { SectionCard } from "../components/section-card";
import type { Category, Entry } from "../types";

type Props = {
  categories: Category[];
  entries: Entry[];
  entryType: "EXPENSE" | "INCOME";
  setEntryType: (type: "EXPENSE" | "INCOME") => void;
  entryStatus: "ACTUAL" | "PLANNED";
  setEntryStatus: (status: "ACTUAL" | "PLANNED") => void;
  categoryId: number | null;
  setCategoryId: (id: number | null) => void;
  entryAmount: string;
  setEntryAmount: (value: string) => void;
  onAddEntry: () => Promise<void>;
};

export function EntriesScreen(props: Props) {
  const visibleCategories = useMemo(
    () => props.categories.filter((category) => category.type === props.entryType),
    [props.categories, props.entryType]
  );

  return (
    <View style={styles.wrapper}>
      <SectionCard title="Szybki wpis">
        <Text variant="labelSmall">Typ</Text>
        <SegmentedButtons
          value={props.entryType}
          onValueChange={(value) => props.setEntryType(value as "EXPENSE" | "INCOME")}
          buttons={[
            { value: "EXPENSE", label: "Wydatek" },
            { value: "INCOME", label: "Przychód" }
          ]}
        />

        <Text variant="labelSmall">Status</Text>
        <SegmentedButtons
          value={props.entryStatus}
          onValueChange={(value) => props.setEntryStatus(value as "ACTUAL" | "PLANNED")}
          buttons={[
            { value: "ACTUAL", label: "Rzeczywisty" },
            { value: "PLANNED", label: "Planowany" }
          ]}
        />

        <Text variant="labelSmall">Kategoria</Text>
        <SegmentedButtons
          value={props.categoryId ? String(props.categoryId) : ""}
          onValueChange={(value) => props.setCategoryId(Number(value))}
          buttons={visibleCategories.slice(0, 4).map((category) => ({ value: String(category.id), label: category.name }))}
        />

        <TextInput
          label="Kwota (PLN)"
          value={props.entryAmount}
          onChangeText={props.setEntryAmount}
          keyboardType="decimal-pad"
          mode="outlined"
          outlineStyle={styles.outline}
        />

        <Button mode="contained" onPress={props.onAddEntry}>Dodaj wpis</Button>
      </SectionCard>

      <SectionCard title="Ostatnie wpisy">
        {props.entries.slice(0, 8).map((entry) => (
          <View key={entry.id} style={styles.row}>
            <Text variant="bodySmall">{entry.category.name}</Text>
            <Text variant="bodySmall" style={styles.amount}>{money(entry.amountCents)}</Text>
          </View>
        ))}
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    paddingVertical: 8
  },
  amount: { fontWeight: "700" },
  outline: { borderRadius: 12 }
});
