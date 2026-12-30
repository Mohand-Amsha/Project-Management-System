import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { radius, useTheme, type Theme } from "@/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "quiet";
}
export function Button({ title, onPress, loading, disabled, variant = "primary", palette }: ButtonProps) {
  const system = useTheme();
  const t = palette ?? system;
  const off = disabled || loading;
  const primary = variant === "primary";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        primary ? { backgroundColor: t.ink } : { backgroundColor: "transparent" },
        { opacity: off ? 0.55 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? t.onInk : t.text} />
      ) : (
        <Text style={[styles.label, { color: primary ? t.onInk : t.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  label: { fontSize: 15, fontWeight: "600", letterSpacing: -0.1 },
});