import { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/hooks/useProjects";
import { getApiErrorMessage } from "@/lib/api";
import { radius, useTheme, type Theme } from "@/theme";
import type { Project, ProjectStatus } from "@/types/project";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
};

function ProjectCard({ project, t }: { project: Project; t: Theme }) {
  const members = project.members.length;
  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
      <View style={styles.cardTop}>
        <View style={[styles.dot, { backgroundColor: project.color }]} />
        <Text style={[styles.key, { color: t.muted, backgroundColor: t.chip }]}>{project.key}</Text>
        <Text style={[styles.status, { color: t.muted }]}>{STATUS_LABEL[project.status] ?? project.status}</Text>
      </View>
      <Text style={[styles.name, { color: t.text }]}>{project.name}</Text>
      {project.description ? (
        <Text numberOfLines={2} style={[styles.desc, { color: t.muted }]}>
          {project.description}
        </Text>
      ) : null}
      <Text style={[styles.meta, { color: t.muted }]}>
        {members} {members === 1 ? "member" : "members"}
      </Text>
    </View>
  );
}

export default function ProjectsScreen() {
  const t = useTheme();
  const { user, logout } = useAuth();
  const { data, isLoading, isError, error, refetch } = useProjects();
  const [pulling, setPulling] = useState(false);

  const refresh = async () => {
    setPulling(true);
    await refetch();
    setPulling(false);
  };

  const firstName = user?.name.split(" ")[0];

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: t.bg }]}>
      <FlatList
        data={data ?? []}
        keyExtractor={(p) => p._id}
        renderItem={({ item }) => <ProjectCard project={item} t={t} />}
        refreshing={pulling}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: t.text }]}>Projects</Text>
              {firstName ? <Text style={[styles.hello, { color: t.muted }]}>Hi, {firstName}</Text> : null}
            </View>
            <Button title="Sign out" variant="quiet" onPress={logout} />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <Text style={[styles.empty, { color: t.muted }]}>Loading your projects…</Text>
          ) : isError ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.empty, { color: t.danger }]}>{getApiErrorMessage(error)}</Text>
              <Button title="Try again" onPress={refresh} />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: t.text }]}>No projects yet</Text>
              <Text style={[styles.empty, { color: t.muted }]}>
                Create your first project on the web app and it will show up here.
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { padding: 20, paddingTop: 12, gap: 12, flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 12 },
  headerText: { gap: 2 },
  title: { fontSize: 30, fontWeight: "700", letterSpacing: -0.8 },
  hello: { fontSize: 15 },
  card: { borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 8 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  key: { fontSize: 11, fontWeight: "600", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: "hidden" },
  status: { marginLeft: "auto", fontSize: 12 },
  name: { fontSize: 18, fontWeight: "600", letterSpacing: -0.3 },
  desc: { fontSize: 14, lineHeight: 20 },
  meta: { fontSize: 12, marginTop: 2 },
  emptyBox: { paddingVertical: 48, alignItems: "center", gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "600" },
  empty: { fontSize: 14, lineHeight: 20, textAlign: "center", maxWidth: 300 },
});