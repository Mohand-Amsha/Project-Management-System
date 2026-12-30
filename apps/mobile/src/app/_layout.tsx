import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { authTheme, useTheme } from "@/theme";
export default function RootLayout() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }));

  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <StatusBar style="auto" />
        <Gate />
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Decides what the person can see: the app, the login screen, or a short waiting / offline screen. */
function Gate() {
  const { status, retry, logout } = useAuth();
  const t = useTheme();

  if (status === "loading") {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={t.muted} />
      </View>
    );
  }

  if (status === "offline") {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <Text style={[styles.title, { color: t.text }]}>Can&apos;t reach ProjectFlow</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Check your connection, and that the backend is running. Your session is still saved.
        </Text>
        <View style={styles.actions}>
          <Button title="Try again" onPress={retry} />
          <Button title="Sign out" variant="quiet" onPress={logout} />
        </View>
      </View>
    );
  }

  const signedIn = status === "signedIn";
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo="/">
        <Stack.Screen name="login" options={{ contentStyle: { backgroundColor: authTheme.bg } }} />
        <Stack.Screen name="signup" options={{ contentStyle: { backgroundColor: authTheme.bg } }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 10 },
  title: { fontSize: 20, fontWeight: "700", letterSpacing: -0.3, textAlign: "center" },
  body: { fontSize: 15, lineHeight: 22, textAlign: "center", maxWidth: 320 },
  actions: { marginTop: 14, gap: 4, alignSelf: "stretch" },
});