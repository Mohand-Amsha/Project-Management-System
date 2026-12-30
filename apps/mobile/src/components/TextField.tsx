import { useState, type ComponentRef, type Ref } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

import { radius, useTheme, type Theme } from "@/theme";

/** What a ref to a text field points at (use it to focus the next field). */
export type TextFieldHandle = ComponentRef<typeof TextInput>;

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  /** Neutral help text under the field (hidden while there is an error). */
  hint?: string;
  /** Adds a Show / Hide button on the right */
  secret?: boolean;
  /** Use these colors instead of the phone's light / dark setting. */
  palette?: Theme;
  ref?: Ref<TextFieldHandle>;
}

export function TextField({ label, error, hint, secret, palette, ref, style, ...input }: TextFieldProps) {
  const system = useTheme();
  const t = palette ?? system;
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: t.muted }]}>{label}</Text>
      <View
        style={[
          styles.box,
          { backgroundColor: t.card, borderColor: error ? t.danger : focused ? t.focus : t.border },
        ]}
      >
        <TextInput
          {...input}
          ref={ref}
          accessibilityLabel={label}
          secureTextEntry={secret ? hidden : input.secureTextEntry}
          placeholderTextColor={t.muted}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[styles.input, { color: t.text }, style]}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
          >
            <Text style={[styles.toggle, { color: t.muted }]}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: t.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.error, { color: t.muted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 13, fontWeight: "500" },
  box: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    gap: 8,
  },
  input: { flex: 1, fontSize: 16, height: "100%", outlineWidth: 0 },
  toggle: { fontSize: 13, fontWeight: "500" },
  error: { fontSize: 12 },
});