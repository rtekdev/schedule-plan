import { StyleSheet, View } from "react-native";
import { Button, SegmentedButtons, Text, TextInput } from "react-native-paper";
import { SectionCard } from "../components/section-card";

type Props = {
  pin: string;
  setPin: (v: string) => void;
  verifyPin: string;
  setVerifyPin: (v: string) => void;
  themePreference: "LIGHT" | "DARK" | "SYSTEM";
  setThemePreference: (v: "LIGHT" | "DARK" | "SYSTEM") => void;
  onSetupPin: () => Promise<void>;
  onVerifyPin: () => Promise<void>;
  onSaveTheme: () => Promise<void>;
  onRestartOnboarding: () => Promise<void>;
};

export function SettingsScreen(props: Props) {
  return (
    <View style={styles.wrapper}>
      <SectionCard title="Dostęp i bezpieczeństwo">
        <TextInput
          label="Ustaw PIN"
          value={props.pin}
          onChangeText={props.setPin}
          keyboardType="number-pad"
          mode="outlined"
          outlineStyle={styles.outline}
        />
        <Button mode="contained" onPress={props.onSetupPin}>Zapisz PIN</Button>

        <TextInput
          label="Zweryfikuj PIN"
          value={props.verifyPin}
          onChangeText={props.setVerifyPin}
          keyboardType="number-pad"
          mode="outlined"
          outlineStyle={styles.outline}
        />
        <Button mode="outlined" onPress={props.onVerifyPin}>Odblokuj</Button>
      </SectionCard>

      <SectionCard title="Wygląd i onboarding">
        <Text variant="labelSmall">Motyw aplikacji</Text>
        <SegmentedButtons
          value={props.themePreference}
          onValueChange={(value) => props.setThemePreference(value as "LIGHT" | "DARK" | "SYSTEM")}
          buttons={[
            { value: "LIGHT", label: "Light" },
            { value: "DARK", label: "Dark" },
            { value: "SYSTEM", label: "System" }
          ]}
        />
        <Button mode="contained-tonal" onPress={props.onSaveTheme}>Zapisz motyw</Button>
        <Button mode="text" onPress={props.onRestartOnboarding}>Uruchom onboarding od nowa</Button>
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  outline: { borderRadius: 12 }
});
