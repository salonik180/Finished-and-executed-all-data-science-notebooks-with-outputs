import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const BASE_URL = "http://192.168.88.94:3000";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Tool {
  id: string;
  icon: string;
  label: string;
  description: string;
  accent: string;
  endpoint: string;
  inputLabel: string;
  placeholder: string;
  extraField?: "length" | "tone" | "fields";
}

// ─── Tool Definitions ─────────────────────────────────────────────────────────

const TOOLS: Tool[] = [
  {
    id: "extract",
    icon: "🔍",
    label: "Extract",
    description: "Pull structured data from any email",
    accent: "#2563EB",
    endpoint: "/api/extract",
    inputLabel: "Email to extract from",
    placeholder: "e.g. Invoice 456 from Mike Store, total $320, due April 1st...",
    extraField: "fields",
  },
  {
    id: "summarize",
    icon: "📝",
    label: "Summarize",
    description: "Condense long emails instantly",
    accent: "#7C3AED",
    endpoint: "/api/summarize",
    inputLabel: "Email to summarize",
    placeholder: "Paste any long email or document here...",
    extraField: "length",
  },
  {
    id: "classify",
    icon: "🏷️",
    label: "Classify",
    description: "Categorize and label your emails",
    accent: "#D97706",
    endpoint: "/api/classify",
    inputLabel: "Email to classify",
    placeholder: "e.g. I am frustrated with the service quality...",
  },
  {
    id: "rewrite",
    icon: "✏️",
    label: "Rewrite",
    description: "Transform email tone and style",
    accent: "#059669",
    endpoint: "/api/rewrite",
    inputLabel: "Email to rewrite",
    placeholder: "hey can u fix this asap its broken and i need it now...",
    extraField: "tone",
  },
  {
    id: "chat",
    icon: "💬",
    label: "Ask AI",
    description: "Free-form AI assistance",
    accent: "#DC2626",
    endpoint: "/api/chat",
    inputLabel: "Your question",
    placeholder: "Ask anything — analyze, explain, draft an email...",
  },
];

const LENGTHS = ["short", "medium", "long"] as const;
const TONES   = ["professional", "casual", "formal", "friendly", "concise"] as const;

// ─── API Helper ───────────────────────────────────────────────────────────────

async function callAPI(endpoint: string, body: Record<string, any>): Promise<string> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const raw = await res.text();
  let json: any;
  try { json = JSON.parse(raw); } catch { throw new Error("Invalid server response"); }
  if (!res.ok) throw new Error(json.error || `Server error ${res.status}`);
  if (!json.success) throw new Error(json.error || "Request failed");

  const d = json.data;
  if (d?.reply)     return d.reply;
  if (d?.summary)   return d.summary;
  if (d?.rewritten) return d.rewritten;
  if (d?.category)  return `Category: ${d.category}\nConfidence: ${d.confidence}\nReason: ${d.reason}`;
  if (d?.extracted) return JSON.stringify(d.extracted, null, 2);
  return JSON.stringify(d, null, 2);
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AIToolsTab() {
  const [activeTool, setActiveTool] = useState<Tool>(TOOLS[0]);
  const [inputText, setInputText]   = useState("");
  const [length, setLength]         = useState<typeof LENGTHS[number]>("short");
  const [tone, setTone]             = useState<typeof TONES[number]>("professional");
  const [fields, setFields]         = useState("name, email, phone, date, amount");
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState<string | null>(null);
  const [error, setError]           = useState<string | null>(null);

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // ─── Switch Tool ────────────────────────────────────────────────────────────
  const switchTool = (tool: Tool) => {
    setActiveTool(tool);
    setResult(null);
    setError(null);
    setInputText("");
  };

  // ─── Run AI ─────────────────────────────────────────────────────────────────
  const runAI = async () => {
    if (!inputText.trim()) { Alert.alert("Input required", `Please enter ${activeTool.inputLabel.toLowerCase()}`); return; }

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      let body: Record<string, any> = {};
      switch (activeTool.id) {
        case "extract":   body = { text: inputText, fields: fields.split(",").map(f => f.trim()) }; break;
        case "summarize": body = { text: inputText, length }; break;
        case "classify":  body = { text: inputText }; break;
        case "rewrite":   body = { text: inputText, tone }; break;
        case "chat":      body = { message: inputText }; break;
      }

      const output = await callAPI(activeTool.endpoint, body);
      setResult(output);

      fadeAnim.setValue(0);
      slideAnim.setValue(20);
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>✉️</Text>
            <View>
              <Text style={styles.headerTitle}>AI Engine</Text>
              <Text style={styles.headerSub}>Email Automation Tools</Text>
            </View>
          </View>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Live</Text>
          </View>
        </View>

        {/* Tool Selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.toolScroll} contentContainerStyle={{ paddingRight: 16 }}>
          {TOOLS.map(tool => {
            const active = activeTool.id === tool.id;
            return (
              <TouchableOpacity
                key={tool.id}
                style={[styles.toolChip, active && { backgroundColor: tool.accent, borderColor: tool.accent }]}
                onPress={() => switchTool(tool)}
              >
                <Text style={styles.toolChipIcon}>{tool.icon}</Text>
                <Text style={[styles.toolChipLabel, active && styles.toolChipLabelActive]}>
                  {tool.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Active Tool Card */}
        <View style={[styles.toolCard, { borderTopColor: activeTool.accent }]}>

          {/* Tool Info */}
          <View style={styles.toolInfo}>
            <View style={[styles.toolIconBox, { backgroundColor: activeTool.accent + "18" }]}>
              <Text style={styles.toolIconBig}>{activeTool.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toolName}>{activeTool.label}</Text>
              <Text style={styles.toolDesc}>{activeTool.description}</Text>
            </View>
          </View>

          {/* Input */}
          <Text style={styles.fieldLabel}>{activeTool.inputLabel}</Text>
          <TextInput
            style={styles.textArea}
            placeholder={activeTool.placeholder}
            placeholderTextColor="#94A3B8"
            multiline
            value={inputText}
            onChangeText={setInputText}
          />

          {/* Extra: Length */}
          {activeTool.extraField === "length" && (
            <>
              <Text style={styles.fieldLabel}>Summary Length</Text>
              <View style={styles.optionRow}>
                {LENGTHS.map(l => (
                  <TouchableOpacity
                    key={l}
                    style={[styles.optionBtn, length === l && { backgroundColor: activeTool.accent, borderColor: activeTool.accent }]}
                    onPress={() => setLength(l)}
                  >
                    <Text style={[styles.optionText, length === l && styles.optionTextActive]}>
                      {l.charAt(0).toUpperCase() + l.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Extra: Tone */}
          {activeTool.extraField === "tone" && (
            <>
              <Text style={styles.fieldLabel}>Writing Tone</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.optionRow}>
                  {TONES.map(t => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.optionBtn, tone === t && { backgroundColor: activeTool.accent, borderColor: activeTool.accent }]}
                      onPress={() => setTone(t)}
                    >
                      <Text style={[styles.optionText, tone === t && styles.optionTextActive]}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </>
          )}

          {/* Extra: Fields */}
          {activeTool.extraField === "fields" && (
            <>
              <Text style={styles.fieldLabel}>Fields to Extract</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="name, email, phone, date, amount"
                placeholderTextColor="#94A3B8"
                value={fields}
                onChangeText={setFields}
              />
            </>
          )}

          {/* Run Button */}
          <TouchableOpacity
            style={[styles.runBtn, { backgroundColor: activeTool.accent }, loading && styles.runBtnDisabled]}
            onPress={runAI}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Text style={styles.runBtnIcon}>▶</Text>
                  <Text style={styles.runBtnText}>Run {activeTool.label}</Text>
                </>
            }
          </TouchableOpacity>
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingCard}>
            <ActivityIndicator color="#2563EB" size="large" />
            <Text style={styles.loadingText}>AI is processing your email...</Text>
            <View style={styles.loadingDots}>
              {[0, 1, 2].map(i => (
                <View key={i} style={[styles.dot, { opacity: 0.3 + i * 0.3 }]} />
              ))}
            </View>
          </View>
        )}

        {/* Error State */}
        {error && !loading && (
          <View style={styles.errorCard}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorMsg}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={runAI}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Result */}
        {result && !loading && (
          <Animated.View style={[styles.resultCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.resultHeader}>
              <View style={[styles.resultBadge, { backgroundColor: activeTool.accent + "18" }]}>
                <Text style={[styles.resultBadgeText, { color: activeTool.accent }]}>
                  {activeTool.icon}  {activeTool.label} Result
                </Text>
              </View>
              <TouchableOpacity onPress={() => setResult(null)}>
                <Text style={styles.clearBtn}>✕ Clear</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.resultDivider, { backgroundColor: activeTool.accent }]} />
            <Text style={styles.resultText}>{result}</Text>
            <TouchableOpacity
              style={[styles.rerunBtn, { borderColor: activeTool.accent }]}
              onPress={runAI}
            >
              <Text style={[styles.rerunText, { color: activeTool.accent }]}>↻ Run Again</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Quick Examples */}
        {!result && !loading && !error && (
          <View style={styles.examplesSection}>
            <Text style={styles.examplesTitle}>QUICK EXAMPLES</Text>
            {[
              { icon: "🧾", text: "Invoice 456 from Mike Store, total $320, due April 1st", tool: "extract" },
              { icon: "📧", text: "AI is transforming every industry from healthcare to finance...", tool: "summarize" },
              { icon: "😤", text: "I'm extremely frustrated with the service, nothing works!", tool: "classify" },
            ].map((ex, i) => (
              <TouchableOpacity
                key={i}
                style={styles.exampleCard}
                onPress={() => {
                  const t = TOOLS.find(t => t.id === ex.tool)!;
                  switchTool(t);
                  setInputText(ex.text);
                }}
              >
                <Text style={styles.exampleIcon}>{ex.icon}</Text>
                <Text style={styles.exampleText} numberOfLines={2}>{ex.text}</Text>
                <Text style={styles.exampleArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: "#F1F5F9" },
  container: { padding: 20, paddingBottom: 60, flexGrow: 1 },

  // Header
  header:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10, marginBottom: 24 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerIcon: { fontSize: 28 },
  headerTitle:{ fontSize: 24, fontWeight: "900", color: "#0F172A" },
  headerSub:  { fontSize: 12, color: "#64748B", marginTop: 2 },
  onlineBadge:{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#F0FDF4", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1.5, borderColor: "#86EFAC" },
  onlineDot:  { width: 6, height: 6, borderRadius: 3, backgroundColor: "#22C55E" },
  onlineText: { color: "#166534", fontSize: 11, fontWeight: "700" },

  // Tool Scroller
  toolScroll: { marginBottom: 20 },
  toolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  toolChipIcon:        { fontSize: 15 },
  toolChipLabel:       { color: "#64748B", fontWeight: "700", fontSize: 13 },
  toolChipLabelActive: { color: "#FFFFFF" },

  // Tool Card
  toolCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 22,
    borderTopWidth: 3,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  toolInfo:    { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 22 },
  toolIconBox: { width: 52, height: 52, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  toolIconBig: { fontSize: 26 },
  toolName:    { fontSize: 18, fontWeight: "900", color: "#0F172A" },
  toolDesc:    { fontSize: 13, color: "#64748B", marginTop: 3 },

  // Fields
  fieldLabel: { fontSize: 11, fontWeight: "700", color: "#64748B", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 },
  textArea: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 14,
    color: "#0F172A",
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: "top",
    marginBottom: 18,
    lineHeight: 22,
  },
  fieldInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 12,
    color: "#0F172A",
    fontSize: 13,
    marginBottom: 18,
    fontFamily: "monospace",
  },

  // Options
  optionRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  optionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  optionText:       { color: "#64748B", fontWeight: "600", fontSize: 13, textTransform: "capitalize" },
  optionTextActive: { color: "#fff" },

  // Run Button
  runBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 17,
    borderRadius: 16,
    marginTop: 4,
  },
  runBtnDisabled: { opacity: 0.5 },
  runBtnIcon:     { color: "#fff", fontSize: 14 },
  runBtnText:     { color: "#fff", fontWeight: "900", fontSize: 16 },

  // Loading
  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    gap: 10,
  },
  loadingText: { color: "#475569", fontSize: 14, fontWeight: "600" },
  loadingDots: { flexDirection: "row", gap: 6, marginTop: 4 },
  dot:         { width: 8, height: 8, borderRadius: 4, backgroundColor: "#2563EB" },

  // Error
  errorCard: {
    backgroundColor: "#FFF1F2",
    borderWidth: 1.5,
    borderColor: "#FECACA",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
    gap: 6,
  },
  errorIcon:  { fontSize: 32 },
  errorTitle: { color: "#DC2626", fontWeight: "800", fontSize: 15 },
  errorMsg:   { color: "#64748B", fontSize: 13, textAlign: "center", lineHeight: 20 },
  retryBtn:   { marginTop: 12, backgroundColor: "#DC2626", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  retryText:  { color: "#fff", fontWeight: "700" },

  // Result
  resultCard: {
    backgroundColor: "#0F172A",
    borderRadius: 22,
    padding: 22,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  resultHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  resultBadge:     { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  resultBadgeText: { fontWeight: "700", fontSize: 12 },
  clearBtn:        { color: "#475569", fontSize: 13, fontWeight: "600" },
  resultDivider:   { height: 2, borderRadius: 1, marginBottom: 16, opacity: 0.6 },
  resultText:      { color: "#CBD5E1", fontSize: 14, lineHeight: 24, fontFamily: "monospace" },
  rerunBtn:        { marginTop: 18, borderWidth: 1.5, padding: 12, borderRadius: 12, alignItems: "center" },
  rerunText:       { fontWeight: "700", fontSize: 14 },

  // Examples
  examplesSection: { marginTop: 4 },
  examplesTitle:   { fontSize: 11, fontWeight: "700", color: "#64748B", letterSpacing: 1.5, marginBottom: 12, textTransform: "uppercase" },
  exampleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  exampleIcon:  { fontSize: 22 },
  exampleText:  { flex: 1, color: "#374151", fontSize: 13, lineHeight: 19 },
  exampleArrow: { color: "#2563EB", fontSize: 18, fontWeight: "700" },
});