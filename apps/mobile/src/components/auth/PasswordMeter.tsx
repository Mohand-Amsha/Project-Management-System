import { StyleSheet, Text, View } from "react-native";

import { STRENGTH_LABELS, passwordScore } from "@/lib/password";
import { authTheme as t } from "@/theme";

const COLORS = ["#6B7280", "#EF4444", "#F97316", "#EAB308", "#10B981"];

/** Four segments that fill as the password meets more of the rules, plus a one-word verdict. */
export function PasswordMeter({ value }: { value: string }) {
  const score = passwordScore(value);
  const color = value ? COLORS[score] : t.border;

  return (
    <View style={styles.row} accessibilityLabel={value ? `Password strength: ${STRENGTH_LABELS[score]}` : "Password strength"}>
      <View style={styles.bars}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: value && i < score ? color : t.border }]} />
        ))}
      </View>
      <Text style={[styles.label, { color: value ? color : t.muted }]}>{value ? STRENGTH_LABELS[score] : "Strength"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  bars: { flex: 1, flexDirection: "row", gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  label: { width: 64, textAlign: "right", fontSize: 12, fontWeight: "500" },
});