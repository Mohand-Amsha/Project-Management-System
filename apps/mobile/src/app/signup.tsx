import { Link } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { PasswordMeter } from "@/components/auth/PasswordMeter";
import { Button } from "@/components/Button";
import { TextField, type TextFieldHandle } from "@/components/TextField";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import { workspaceSlug } from "@/lib/slug";
import { fieldErrors, signupSchema } from "@/lib/validation";
import { authTheme as t } from "@/theme";

export default function SignupScreen() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const emailRef = useRef<TextFieldHandle>(null);
  const passwordRef = useRef<TextFieldHandle>(null);
  const workspaceRef = useRef<TextFieldHandle>(null);

  const values = { name, email, password, organizationName };
  const errors = showErrors ? fieldErrors(signupSchema, values) : null;
  const slug = workspaceSlug(organizationName);

  const submit = async () => {
    setShowErrors(true);
    setFormError(null);
    if (fieldErrors(signupSchema, values)) return;
    setSubmitting(true);
    try {
      await register({ name, email, password, organizationName });
      // The route guard moves us to the app as soon as the session is saved
    } catch (err) {
      setFormError(getApiErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen mode="signup">
      <Text accessibilityRole="header" style={styles.heading}>
        Create your workspace
      </Text>
      <Text style={styles.sub}>Set up your account and a workspace for your team.</Text>

      <View style={styles.fields}>
        <TextField
          palette={t}
          label="Full name"
          value={name}
          onChangeText={setName}
          error={errors?.name}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <TextField
          palette={t}
          ref={emailRef}
          label="Work email"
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
        <View style={styles.passwordGroup}>
          <TextField
            palette={t}
            ref={passwordRef}
            label="Password"
            value={password}
            onChangeText={setPassword}
            error={errors?.password}
            placeholder="At least 8 characters"
            secret
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => workspaceRef.current?.focus()}
          />
          <PasswordMeter value={password} />
        </View>
        <TextField
          palette={t}
          ref={workspaceRef}
          label="Workspace name"
          value={organizationName}
          onChangeText={setOrganizationName}
          error={errors?.organizationName}
          hint={slug ? `Workspace ID: ${slug}-xxxxxx` : "Your team or company. You can invite people later."}
          autoComplete="organization"
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        {formError ? (
          <Text accessibilityRole="alert" style={styles.banner}>
            {formError}
          </Text>
        ) : null}

        <Button palette={t} title="Create workspace" onPress={submit} loading={submitting} />
      </View>

      <Text style={styles.footer}>
        Already have an account?{" "}
        <Link href="/login" style={styles.link}>
          Sign in
        </Link>
      </Text>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: "700", letterSpacing: -0.7, color: t.text },
  sub: { fontSize: 15, color: t.muted, marginTop: 6, marginBottom: 22 },
  fields: { gap: 16 },
  passwordGroup: { gap: 10 },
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
});