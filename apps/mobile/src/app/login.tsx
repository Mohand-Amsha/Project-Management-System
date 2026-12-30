import { Link } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { TextField, type TextFieldHandle } from "@/components/TextField";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { fieldErrors, loginSchema } from "@/lib/validation";
import { authTheme as t } from "@/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<TextFieldHandle>(null);

  const errors = showErrors ? fieldErrors(loginSchema, { email, password }) : null;

  const submit = async () => {
    setShowErrors(true);
    setFormError(null);
    if (fieldErrors(loginSchema, { email, password })) return;
    setSubmitting(true);
    try {
      await login(email, password);
      // The route guard moves us to the app as soon as the session is saved
    } catch (err) {
      setFormError(getApiErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen mode="login">
      <Text accessibilityRole="header" style={styles.heading}>
        Welcome back
      </Text>
      <Text style={styles.sub}>Sign in to pick up where you left off.</Text>

      <View style={styles.fields}>
        <TextField
          palette={t}
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors?.email}
          placeholder="you@company.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          palette={t}
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={setPassword}
          error={errors?.password}
          placeholder="Your password"
          secret
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        {formError ? (
          <Text accessibilityRole="alert" style={styles.banner}>
            {formError}
          </Text>
        ) : null}

        <Button palette={t} title="Sign in" onPress={submit} loading={submitting} />
      </View>

      <Text style={styles.footer}>
        New to ProjectFlow?{" "}
        <Link href="/signup" style={styles.link}>
          Create an account
        </Link>
      </Text>

      {__DEV__ ? <Text style={styles.dev}>Server: {API_URL}</Text> : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: "700", letterSpacing: -0.7, color: t.text },
  sub: { fontSize: 15, color: t.muted, marginTop: 6, marginBottom: 22 },
  fields: { gap: 16 },
  banner: {
    fontSize: 13,
    lineHeight: 18,
    color: "#FECACA",
    backgroundColor: "rgba(239,68,68,0.12)",
    borderColor: "rgba(248,113,113,0.35)",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  footer: { fontSize: 14, color: t.muted, textAlign: "center", marginTop: 24 },
  link: { color: t.text, fontWeight: "600" },
  dev: { fontSize: 12, color: "#5E6679", marginTop: 20, textAlign: "center" },
});