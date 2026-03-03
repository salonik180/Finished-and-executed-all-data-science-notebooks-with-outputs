import * as DocumentPicker from "expo-document-picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

// ─── Change this to your server IP shown in terminal ─────────────────────────
const API_URL = "http://192.168.88.94:3000";

// ─── API Helpers ──────────────────────────────────────────────────────────────

async function apiPost(endpoint: string, body: Record<string, any>) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Request failed");
  return data;
}

async function uploadFile(file: any) {
  const form = new FormData();
  form.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || "application/octet-stream"
  } as any);

  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: form
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Upload failed");
  }
  return res.json();
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = "compose" | "summarize" | "classify" | "rewrite" | "extract" | "upload";

interface Result {
  label: string;
  value: string;
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function AppIndex() {
  const [user, setUser]         = useState<{ email: string } | null>(null);
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");

  const [activeTab, setActiveTab]   = useState<Tab>("compose");
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState<Result | null>(null);

  // Tab inputs
  const [chatMsg, setChatMsg]       = useState("");
  const [sumText, setSumText]       = useState("");
  const [sumLength, setSumLength]   = useState<"short"|"medium"|"long">("short");
  const [clsText, setClsText]       = useState("");
  const [rewText, setRewText]       = useState("");
  const [rewTone, setRewTone]       = useState("professional");
  const [extText, setExtText]       = useState("");
  const [processing, setProcessing] = useState(false);

  // ─── Auth ──────────────────────────────────────────────────────────────────

  const handleAuth = () => {
    if (!email.includes("@")) { Alert.alert("Enter a valid email"); return; }
    if (password.length < 6)  { Alert.alert("Password must be at least 6 characters"); return; }
    setUser({ email });
  };

  // ─── Run AI action ─────────────────────────────────────────────────────────

  const runAction = async () => {
    setLoading(true);
    setResult(null);
    try {
      let data: any;

      if (activeTab === "compose") {
        if (!chatMsg.trim()) { Alert.alert("Describe the email you want to write"); return; }
        data = await apiPost("/api/chat", {
          message: chatMsg,
          systemPrompt: "You are an expert email writer. Write a professional, clear, and compelling email based on the user's description. Include a subject line at the top formatted as 'Subject: ...' followed by the email body."
        });
        setResult({ label: "✉️ Generated Email", value: data.data.reply });

      } else if (activeTab === "summarize") {
        if (!sumText.trim()) { Alert.alert("Paste an email to summarize"); return; }
        data = await apiPost("/api/summarize", { text: sumText, length: sumLength });
        setResult({ label: "📋 Email Summary", value: data.data.summary });

      } else if (activeTab === "classify") {
        if (!clsText.trim()) { Alert.alert("Paste an email to classify"); return; }
        data = await apiPost("/api/classify", {
          text: clsText,
          categories: ["Urgent", "Follow-up", "Newsletter", "Spam", "Support", "Sales", "Personal", "Invoice"]
        });
        setResult({
          label: "🏷️ Email Classification",
          value: `Category: ${data.data.category}\nConfidence: ${data.data.confidence}\nReason: ${data.data.reason}`
        });

      } else if (activeTab === "rewrite") {
        if (!rewText.trim()) { Alert.alert("Paste an email to rewrite"); return; }
        data = await apiPost("/api/rewrite", { text: rewText, tone: rewTone });
        setResult({ label: `✏️ Rewritten (${rewTone})`, value: data.data.rewritten });

      } else if (activeTab === "extract") {
        if (!extText.trim()) { Alert.alert("Paste an email to extract info from"); return; }
        data = await apiPost("/api/extract", {
          text: extText,
          fields: ["sender_name", "sender_email", "phone", "deadline", "action_required", "amount", "company"]
        });
        setResult({ label: "🔍 Extracted Info", value: JSON.stringify(data.data.extracted, null, 2) });
      }

    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  };

  // ─── Upload ────────────────────────────────────────────────────────────────

  const handleUpload = async () => {
    try {
      const pick = await DocumentPicker.getDocumentAsync({});
      if (pick.canceled) return;
      setProcessing(true);
      await uploadFile(pick.assets[0]);
      Alert.alert("✅ Success", "Email file uploaded — automation pipeline triggered!");
    } catch (err: any) {
      Alert.alert("Upload failed", err.message);
    } finally {
      setProcessing(false);
    }
  };

  // ─── Auth Screen ───────────────────────────────────────────────────────────

  if (!user) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <View style={styles.authCard}>
          {/* Logo area */}
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>✉️</Text>
          </View>
          <Text style={styles.brand}>Email Automation</Text>
          <Text style={styles.brandSub}>AI-powered email management</Text>

          <View style={styles.featureRow}>
            {["✍️ Write", "📋 Summarize", "🏷️ Classify", "✏️ Rewrite"].map(f => (
              <View key={f} style={styles.featureChip}>
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.inputLabel}>Email address</Text>
          <TextInput
            style={styles.input}
            placeholder="you@company.com"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Text style={styles.inputLabel}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Min. 6 characters"
            placeholderTextColor="#64748B"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth}>
            <Text style={styles.btnText}>Sign In  →</Text>
          </TouchableOpacity>
          <Text style={styles.termsText}>Secure • Private • AI-Powered</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ─── Tab Content ───────────────────────────────────────────────────────────

  const renderTabContent = () => {
    switch (activeTab) {

      case "compose":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>✍️ Compose Email</Text>
              <Text style={styles.tabDesc}>Describe what you want to say — AI writes the full email for you</Text>
            </View>
            <Text style={styles.label}>What should the email be about?</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="e.g. Follow up with a client about their unpaid invoice from last month, keep it polite but firm..."
              placeholderTextColor="#64748B"
              multiline
              value={chatMsg}
              onChangeText={setChatMsg}
            />
          </>
        );

      case "summarize":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>📋 Summarize Email</Text>
              <Text style={styles.tabDesc}>Paste a long email and get a quick summary</Text>
            </View>
            <Text style={styles.label}>Paste email content</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Paste the full email here..."
              placeholderTextColor="#64748B"
              multiline
              value={sumText}
              onChangeText={setSumText}
            />
            <Text style={styles.label}>Summary length</Text>
            <View style={styles.toggleRow}>
              {(["short","medium","long"] as const).map(l => (
                <TouchableOpacity
                  key={l}
                  style={[styles.toggleBtn, sumLength === l && styles.toggleActive]}
                  onPress={() => setSumLength(l)}
                >
                  <Text style={[styles.toggleText, sumLength === l && styles.toggleTextActive]}>
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        );

      case "classify":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>🏷️ Classify Email</Text>
              <Text style={styles.tabDesc}>Automatically categorize any email by type and priority</Text>
            </View>
            <Text style={styles.label}>Paste email to classify</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Paste the email content here..."
              placeholderTextColor="#64748B"
              multiline
              value={clsText}
              onChangeText={setClsText}
            />
          </>
        );

      case "rewrite":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>✏️ Rewrite Email</Text>
              <Text style={styles.tabDesc}>Improve or change the tone of any email instantly</Text>
            </View>
            <Text style={styles.label}>Paste email to rewrite</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Paste the email you want to improve..."
              placeholderTextColor="#64748B"
              multiline
              value={rewText}
              onChangeText={setRewText}
            />
            <Text style={styles.label}>Select tone</Text>
            <View style={styles.toggleRow}>
              {["professional","casual","formal","friendly","concise"].map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.toggleBtn, rewTone === t && styles.toggleActive]}
                  onPress={() => setRewTone(t)}
                >
                  <Text style={[styles.toggleText, rewTone === t && styles.toggleTextActive]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        );

      case "extract":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>🔍 Extract Info</Text>
              <Text style={styles.tabDesc}>Pull out names, emails, deadlines & actions from any email</Text>
            </View>
            <Text style={styles.label}>Paste email to extract from</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="e.g. Hi, I'm John from Acme Corp. Please send the invoice to billing@acme.com by Friday March 10th. Total amount due: $2,500..."
              placeholderTextColor="#64748B"
              multiline
              value={extText}
              onChangeText={setExtText}
            />
          </>
        );

      case "upload":
        return (
          <>
            <View style={styles.tabHeader}>
              <Text style={styles.tabTitle}>📤 Bulk Upload</Text>
              <Text style={styles.tabDesc}>Upload email files to trigger your automation pipeline</Text>
            </View>
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={handleUpload}
              disabled={processing}
            >
              {processing
                ? <ActivityIndicator color="#2563EB" size="large" />
                : <>
                    <Text style={styles.uploadIcon}>📧</Text>
                    <Text style={styles.uploadText}>Tap to upload email file</Text>
                    <Text style={styles.uploadSub}>Supports .eml, .pdf, .docx, .csv</Text>
                  </>
              }
            </TouchableOpacity>
          </>
        );
    }
  };

  // ─── Dashboard ─────────────────────────────────────────────────────────────

  const tabs: { key: Tab; icon: string; label: string }[] = [
    { key: "compose",   icon: "✍️",  label: "Compose"   },
    { key: "summarize", icon: "📋", label: "Summarize" },
    { key: "classify",  icon: "🏷️",  label: "Classify"  },
    { key: "rewrite",   icon: "✏️",  label: "Rewrite"   },
    { key: "extract",   icon: "🔍", label: "Extract"   },
    { key: "upload",    icon: "📤", label: "Upload"    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F1F5F9" }}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>✉️</Text>
          <View>
            <Text style={styles.headerTitle}>Email Automation</Text>
            <Text style={styles.headerSub}>Signed in as {user.email}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => setUser(null)} style={styles.signOutBtn}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        {[
          { icon: "✍️", label: "Compose" },
          { icon: "🔍", label: "Extract" },
          { icon: "🏷️", label: "Classify" },
          { icon: "⚡", label: "Automate" },
        ].map(s => (
          <View key={s.label} style={styles.statItem}>
            <Text style={styles.statIcon}>{s.icon}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Tab Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => { setActiveTab(tab.key); setResult(null); }}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body}>

        {/* Tab Content Card */}
        <View style={styles.card}>
          {renderTabContent()}

          {activeTab !== "upload" && (
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={runAction}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.btnText}>⚡ Run AI Automation</Text>
              }
            </TouchableOpacity>
          )}
        </View>

        {/* Result Box */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultLabel}>{result.label}</Text>
              <View style={styles.resultBadge}>
                <Text style={styles.resultBadgeText}>AI Generated</Text>
              </View>
            </View>
            <View style={styles.resultDivider} />
            <Text style={styles.resultValue}>{result.value}</Text>
          </View>
        )}

        {/* Bottom tip */}
        <View style={styles.tipBox}>
          <Text style={styles.tipText}>💡 Tip: Use "Compose" to write emails from scratch, "Rewrite" to improve existing ones, and "Extract" to pull key details automatically.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  // ── Auth ──
  authContainer: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#0F172A"
  },
  authCard: {
    backgroundColor: "#1E293B",
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#334155"
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16
  },
  logoIcon:  { fontSize: 34 },
  brand: {
    fontSize: 26,
    fontWeight: "900",
    color: "#F8FAFC",
    textAlign: "center",
    marginBottom: 4
  },
  brandSub: {
    color: "#64748B",
    textAlign: "center",
    marginBottom: 20,
    fontSize: 13
  },
  featureRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginBottom: 24
  },
  featureChip: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#2563EB"
  },
  featureText: { color: "#93C5FD", fontSize: 12, fontWeight: "600" },
  inputLabel:  { color: "#94A3B8", fontSize: 12, fontWeight: "600", marginBottom: 6 },
  termsText:   { color: "#475569", fontSize: 11, textAlign: "center", marginTop: 16 },

  // ── Header ──
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#2563EB"
  },
  headerLeft:  { flexDirection: "row", alignItems: "center", gap: 10 },
  headerIcon:  { fontSize: 26 },
  headerTitle: { fontSize: 18, fontWeight: "900", color: "#FFFFFF" },
  headerSub:   { fontSize: 11, color: "#BFDBFE", marginTop: 1 },
  signOutBtn:  { backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  signOutText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },

  // ── Stats Bar ──
  statsBar: {
    flexDirection: "row",
    backgroundColor: "#1D4ED8",
    paddingVertical: 10,
    paddingHorizontal: 20,
    justifyContent: "space-between"
  },
  statItem:  { alignItems: "center" },
  statIcon:  { fontSize: 18, marginBottom: 2 },
  statLabel: { fontSize: 10, color: "#BFDBFE", fontWeight: "600" },

  // ── Tab Bar ──
  tabBar: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0"
  },
  tab: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 6,
    backgroundColor: "#F1F5F9"
  },
  tabActive:      { backgroundColor: "#2563EB" },
  tabIcon:        { fontSize: 16, marginBottom: 2 },
  tabLabel:       { fontSize: 11, fontWeight: "600", color: "#64748B" },
  tabLabelActive: { color: "#FFFFFF" },

  // ── Body ──
  body: { padding: 16, paddingBottom: 40 },

  // ── Card ──
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3
  },

  // ── Tab header ──
  tabHeader: { marginBottom: 16 },
  tabTitle:  { fontSize: 17, fontWeight: "800", color: "#0F172A", marginBottom: 4 },
  tabDesc:   { fontSize: 13, color: "#64748B", lineHeight: 18 },

  // ── Form ──
  label: { fontSize: 13, fontWeight: "700", color: "#374151", marginBottom: 8, marginTop: 4 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    padding: 14,
    borderRadius: 14,
    marginBottom: 14,
    color: "#0F172A",
    fontSize: 14
  },
  multiline: { minHeight: 120, textAlignVertical: "top" },

  // ── Toggles ──
  toggleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#E2E8F0"
  },
  toggleActive:     { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  toggleText:       { fontSize: 12, fontWeight: "600", color: "#64748B" },
  toggleTextActive: { color: "#FFFFFF" },

  // ── Buttons ──
  primaryBtn: {
    backgroundColor: "#2563EB",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 4
  },
  btnDisabled: { backgroundColor: "#93C5FD" },
  btnText:     { color: "#fff", fontWeight: "800", fontSize: 15 },

  // ── Upload ──
  uploadBox: {
    borderWidth: 2,
    borderColor: "#BFDBFE",
    borderStyle: "dashed",
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    marginTop: 8
  },
  uploadIcon: { fontSize: 44, marginBottom: 12 },
  uploadText: { fontSize: 16, fontWeight: "700", color: "#1E40AF", marginBottom: 6 },
  uploadSub:  { fontSize: 12, color: "#64748B" },

  // ── Result ──
  resultCard: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4
  },
  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  resultLabel:     { fontSize: 13, fontWeight: "800", color: "#F8FAFC" },
  resultBadge:     { backgroundColor: "#2563EB", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  resultBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  resultDivider:   { height: 1, backgroundColor: "#1E293B", marginBottom: 12 },
  resultValue:     { fontSize: 14, color: "#94A3B8", lineHeight: 22, fontFamily: "monospace" },

  // ── Tip ──
  tipBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#2563EB"
  },
  tipText: { fontSize: 12, color: "#1E40AF", lineHeight: 18 }
});