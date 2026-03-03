import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

const BASE_URL = "http://192.168.88.94:3000"; // ← your server IP

// ─── Types ────────────────────────────────────────────────────────────────────

interface AutomationRule {
  id: string;
  name: string;
  triggerType: string;
  actionType: string;
  active: boolean;
  createdAt?: string;
  runCount?: number;
}

interface RecentTask {
  id: string;
  reference: string;
  status: "success" | "error" | "pending";
  timestamp?: string;
}

interface ServerStats {
  totalRules: number;
  activeRules: number;
  totalRuns: number;
  serverUptime: string;
}

// ─── API Helper ───────────────────────────────────────────────────────────────

async function api(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Trigger & Action Options ─────────────────────────────────────────────────

const TRIGGER_TYPES = ["manual", "schedule", "webhook", "file_upload", "api_call"];
const ACTION_TYPES  = ["notify_admin", "summarize", "classify", "rewrite", "extract", "send_email"];

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AutomationsTab() {
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [automations, setAutomations]   = useState<AutomationRule[]>([]);
  const [recentTasks, setRecentTasks]   = useState<RecentTask[]>([]);
  const [stats, setStats]               = useState<ServerStats | null>(null);
  const [serverOnline, setServerOnline] = useState(false);

  // Create form state
  const [showForm, setShowForm]       = useState(false);
  const [newName, setNewName]         = useState("");
  const [triggerType, setTriggerType] = useState("manual");
  const [actionType, setActionType]   = useState("notify_admin");
  const [isActive, setIsActive]       = useState(true);
  const [creating, setCreating]       = useState(false);

  // Run state
  const [runningId, setRunningId] = useState<string | null>(null);

  // ─── Load Data ──────────────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    try {
      await api("/");
      setServerOnline(true);

      const [rules, tasks, serverStats] = await Promise.allSettled([
        api("/api/automations"),
        api("/api/automations/recent"),
        api("/api/automations/stats"),
      ]);

      if (rules.status === "fulfilled")
        setAutomations(Array.isArray(rules.value) ? rules.value : rules.value.data || []);
      if (tasks.status === "fulfilled")
        setRecentTasks(Array.isArray(tasks.value) ? tasks.value : tasks.value.data || []);
      if (serverStats.status === "fulfilled")
        setStats(serverStats.value.data || serverStats.value);
    } catch {
      setServerOnline(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  // ─── Create Rule ────────────────────────────────────────────────────────────

  const createRule = async () => {
    if (!newName.trim()) { Alert.alert("Validation", "Enter a workflow name"); return; }
    setCreating(true);
    try {
      await api("/api/automations", {
        method: "POST",
        body: JSON.stringify({ name: newName.trim(), active: isActive, triggerType, actionType }),
      });
      setNewName("");
      setShowForm(false);
      loadData();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setCreating(false);
    }
  };

  // ─── Toggle Rule ────────────────────────────────────────────────────────────

  const toggleRule = async (id: string, current: boolean) => {
    try {
      await api(`/api/automations/${id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ active: !current }),
      });
      setAutomations(prev => prev.map(r => r.id === id ? { ...r, active: !current } : r));
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  // ─── Run Rule ───────────────────────────────────────────────────────────────

  const runRule = async (rule: AutomationRule) => {
    setRunningId(rule.id);
    try {
      const result = await api(`/api/automations/${rule.id}/run`, { method: "POST" });
      Alert.alert("✅ Automation Ran", result.data?.message || "Completed successfully");
      loadData();
    } catch (err: any) {
      Alert.alert("❌ Failed", err.message);
    } finally {
      setRunningId(null);
    }
  };

  // ─── Delete Rule ────────────────────────────────────────────────────────────

  const deleteRule = (id: string, name: string) => {
    Alert.alert("Delete Automation", `Delete "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await api(`/api/automations/${id}`, { method: "DELETE" });
            loadData();
          } catch (err: any) {
            Alert.alert("Error", err.message);
          }
        }
      }
    ]);
  };

  // ─── Loading Screen ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <Text style={styles.loadingIcon}>✉️</Text>
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 16 }} />
        <Text style={styles.loadingText}>Connecting to server...</Text>
        <Text style={styles.loadingUrl}>{BASE_URL}</Text>
      </SafeAreaView>
    );
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F1F5F9" }}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" />}
      >

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>⚡</Text>
            <View>
              <Text style={styles.title}>Email Workflows</Text>
              <Text style={styles.subtitle}>{automations.length} automations configured</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, serverOnline ? styles.statusOnline : styles.statusOffline]}>
            <View style={[styles.statusDot, serverOnline ? styles.dotOnline : styles.dotOffline]} />
            <Text style={[styles.statusText, { color: serverOnline ? "#166534" : "#991B1B" }]}>
              {serverOnline ? "Online" : "Offline"}
            </Text>
          </View>
        </View>

        {/* Server Offline Banner */}
        {!serverOnline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineTitle}>⚠️ Cannot reach server</Text>
            <Text style={styles.offlineMsg}>Make sure your server is running at:</Text>
            <Text style={styles.offlineUrl}>{BASE_URL}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
              <Text style={styles.retryText}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stats Row */}
        {stats && (
          <View style={styles.statsRow}>
            {[
              { label: "Total",  value: stats.totalRules,  icon: "📋" },
              { label: "Active", value: stats.activeRules, icon: "✅" },
              { label: "Runs",   value: stats.totalRuns,   icon: "▶️"  },
            ].map(s => (
              <View key={s.label} style={styles.statCard}>
                <Text style={styles.statIcon}>{s.icon}</Text>
                <Text style={styles.statValue}>{s.value ?? 0}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>RECENT ACTIVITY</Text>
          <View style={styles.activityCard}>
            {recentTasks.length === 0 ? (
              <Text style={styles.emptyText}>No recent activity yet</Text>
            ) : (
              recentTasks.slice(0, 5).map(t => (
                <View key={t.id} style={styles.activityRow}>
                  <Text style={styles.activityDot}>
                    {t.status === "success" ? "🟢" : t.status === "error" ? "🔴" : "🟡"}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activityRef}>{t.reference}</Text>
                    {t.timestamp && (
                      <Text style={styles.activityTime}>{new Date(t.timestamp).toLocaleTimeString()}</Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Create Automation */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.createToggle, showForm && styles.createToggleCancel]}
            onPress={() => setShowForm(!showForm)}
          >
            <Text style={styles.createToggleText}>
              {showForm ? "✕  Cancel" : "+ New Email Automation"}
            </Text>
          </TouchableOpacity>

          {showForm && (
            <View style={styles.formCard}>
              <Text style={styles.formLabel}>Workflow Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Daily Invoice Summary"
                placeholderTextColor="#94A3B8"
                value={newName}
                onChangeText={setNewName}
              />

              <Text style={styles.formLabel}>Trigger</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                <View style={styles.chipRow}>
                  {TRIGGER_TYPES.map(t => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.chip, triggerType === t && styles.chipActive]}
                      onPress={() => setTriggerType(t)}
                    >
                      <Text style={[styles.chipText, triggerType === t && styles.chipTextActive]}>
                        {t.replace(/_/g, " ")}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <Text style={styles.formLabel}>Action</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                <View style={styles.chipRow}>
                  {ACTION_TYPES.map(a => (
                    <TouchableOpacity
                      key={a}
                      style={[styles.chip, actionType === a && styles.chipActive]}
                      onPress={() => setActionType(a)}
                    >
                      <Text style={[styles.chipText, actionType === a && styles.chipTextActive]}>
                        {a.replace(/_/g, " ")}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Activate immediately</Text>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ false: "#CBD5E1", true: "#2563EB" }}
                  thumbColor="#fff"
                />
              </View>

              <TouchableOpacity
                style={[styles.createBtn, creating && styles.createBtnDisabled]}
                onPress={createRule}
                disabled={creating}
              >
                {creating
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.createBtnText}>⚡ Create Automation</Text>
                }
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Automation Rules */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>WORKFLOWS ({automations.length})</Text>

          {automations.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>✉️</Text>
              <Text style={styles.emptyTitle}>No automations yet</Text>
              <Text style={styles.emptySubtitle}>Create your first email workflow above</Text>
            </View>
          ) : (
            automations.map(rule => (
              <View key={rule.id} style={styles.ruleCard}>
                <View style={styles.ruleHeader}>
                  <View style={[styles.ruleIconBox, rule.active ? styles.ruleIconActive : styles.ruleIconInactive]}>
                    <Text style={styles.ruleIconText}>⚡</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ruleName}>{rule.name}</Text>
                    <Text style={styles.ruleMeta}>
                      {rule.triggerType.replace(/_/g, " ")} → {rule.actionType.replace(/_/g, " ")}
                    </Text>
                    {rule.runCount !== undefined && (
                      <Text style={styles.ruleRuns}>▶ {rule.runCount} runs</Text>
                    )}
                  </View>
                  <Switch
                    value={rule.active}
                    onValueChange={() => toggleRule(rule.id, rule.active)}
                    trackColor={{ false: "#CBD5E1", true: "#2563EB" }}
                    thumbColor="#fff"
                    style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
                  />
                </View>

                <View style={styles.ruleActions}>
                  <TouchableOpacity
                    style={[styles.runBtn, runningId === rule.id && styles.runBtnLoading]}
                    onPress={() => runRule(rule)}
                    disabled={runningId !== null}
                  >
                    {runningId === rule.id
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={styles.runBtnText}>▶  Run Now</Text>
                    }
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => deleteRule(rule.id, rule.name)}
                  >
                    <Text style={styles.deleteBtnText}>🗑  Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  container: { padding: 20, paddingBottom: 60, backgroundColor: "#F1F5F9", flexGrow: 1 },

  // Loading
  loadingScreen: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F1F5F9", gap: 8 },
  loadingIcon:   { fontSize: 48 },
  loadingText:   { color: "#475569", fontSize: 15, marginTop: 8, fontWeight: "600" },
  loadingUrl:    { color: "#94A3B8", fontSize: 12, fontFamily: "monospace" },

  // Header
  header:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20, marginTop: 10 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerIcon: { fontSize: 28 },
  title:      { fontSize: 22, fontWeight: "900", color: "#0F172A" },
  subtitle:   { fontSize: 12, color: "#64748B", marginTop: 2 },

  // Status Badge
  statusBadge:   { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5 },
  statusOnline:  { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" },
  statusOffline: { backgroundColor: "#FFF1F2", borderColor: "#FECACA" },
  statusDot:     { width: 7, height: 7, borderRadius: 4 },
  dotOnline:     { backgroundColor: "#22C55E" },
  dotOffline:    { backgroundColor: "#EF4444" },
  statusText:    { fontSize: 12, fontWeight: "700" },

  // Offline Banner
  offlineBanner: { backgroundColor: "#FFF1F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 16, padding: 18, marginBottom: 20 },
  offlineTitle:  { color: "#DC2626", fontWeight: "800", fontSize: 15, marginBottom: 6 },
  offlineMsg:    { color: "#64748B", fontSize: 13 },
  offlineUrl:    { color: "#2563EB", fontFamily: "monospace", fontSize: 13, marginTop: 4 },
  retryBtn:      { marginTop: 12, backgroundColor: "#2563EB", padding: 12, borderRadius: 12, alignItems: "center" },
  retryText:     { color: "#fff", fontWeight: "700" },

  // Stats
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue:{ fontSize: 24, fontWeight: "900", color: "#2563EB" },
  statLabel:{ fontSize: 10, color: "#64748B", marginTop: 2, fontWeight: "700", textTransform: "uppercase" },

  // Sections
  section:      { marginBottom: 24 },
  sectionTitle: { fontSize: 11, fontWeight: "700", color: "#64748B", letterSpacing: 1.5, marginBottom: 12, textTransform: "uppercase" },

  // Activity
  activityCard: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  activityRow:  { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 12 },
  activityDot:  { fontSize: 12, marginTop: 2 },
  activityRef:  { color: "#1E293B", fontSize: 13, fontWeight: "600" },
  activityTime: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  emptyText:    { color: "#94A3B8", fontSize: 13, textAlign: "center", paddingVertical: 8 },

  // Create Toggle
  createToggle:       { backgroundColor: "#2563EB", padding: 16, borderRadius: 16, alignItems: "center" },
  createToggleCancel: { backgroundColor: "#F1F5F9", borderWidth: 1.5, borderColor: "#E2E8F0" },
  createToggleText:   { color: "#fff", fontWeight: "800", fontSize: 15 },

  // Form
  formCard:  { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 20, marginTop: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  formLabel: { fontSize: 11, fontWeight: "700", color: "#64748B", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.8 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    padding: 14,
    borderRadius: 12,
    marginBottom: 18,
    color: "#0F172A",
    fontSize: 14
  },

  // Chips
  chipRow:        { flexDirection: "row", gap: 8 },
  chip:           { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: "#F1F5F9", borderWidth: 1.5, borderColor: "#E2E8F0" },
  chipActive:     { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  chipText:       { color: "#64748B", fontSize: 12, fontWeight: "600", textTransform: "capitalize" },
  chipTextActive: { color: "#fff" },

  // Switch Row
  switchRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  switchLabel: { color: "#374151", fontSize: 14, fontWeight: "600" },

  // Create Button
  createBtn:         { backgroundColor: "#2563EB", padding: 16, borderRadius: 14, alignItems: "center" },
  createBtnDisabled: { opacity: 0.6 },
  createBtnText:     { color: "#fff", fontWeight: "800", fontSize: 15 },

  // Rule Cards
  ruleCard:    { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 18, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  ruleHeader:  { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 },
  ruleIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  ruleIconActive:   { backgroundColor: "#EFF6FF" },
  ruleIconInactive: { backgroundColor: "#F1F5F9" },
  ruleIconText:{ fontSize: 18 },
  ruleName:    { color: "#0F172A", fontSize: 15, fontWeight: "800" },
  ruleMeta:    { color: "#64748B", fontSize: 12, marginTop: 3, textTransform: "capitalize" },
  ruleRuns:    { color: "#2563EB", fontSize: 11, marginTop: 4, fontWeight: "600" },
  ruleActions: { flexDirection: "row", gap: 10 },

  runBtn:        { flex: 1, backgroundColor: "#2563EB", padding: 12, borderRadius: 12, alignItems: "center" },
  runBtnLoading: { backgroundColor: "#93C5FD" },
  runBtnText:    { color: "#fff", fontWeight: "700", fontSize: 13 },

  deleteBtn:     { backgroundColor: "#FFF1F2", borderWidth: 1.5, borderColor: "#FECACA", padding: 12, borderRadius: 12, alignItems: "center", paddingHorizontal: 16 },
  deleteBtnText: { color: "#DC2626", fontWeight: "700", fontSize: 13 },

  // Empty State
  emptyCard:     { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 40, alignItems: "center", borderWidth: 1.5, borderColor: "#E2E8F0", borderStyle: "dashed" },
  emptyIcon:     { fontSize: 44, marginBottom: 12 },
  emptyTitle:    { color: "#374151", fontSize: 16, fontWeight: "700", marginBottom: 6 },
  emptySubtitle: { color: "#94A3B8", fontSize: 13 },
});