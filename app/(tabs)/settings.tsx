import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserPreferences {
  isDarkMode: boolean;
  notifications: boolean;
  autoSave: boolean;
  language: 'English' | 'Swahili';
}

const defaultPrefs: UserPreferences = {
  isDarkMode: true,
  notifications: true,
  autoSave: true,
  language: 'English',
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs]     = useState<UserPreferences>(defaultPrefs);
  const [saved, setSaved]     = useState(false);

  const fadeAnim   = useRef(new Animated.Value(0)).current;
  const slideAnim  = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]).start();
    }, 350);
  }, []);

  const updatePref = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    setPrefs(prev => ({ ...prev, [key]: value }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const restoreDefaults = () => {
    Alert.alert('Restore Defaults', 'Reset all settings to default?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => setPrefs(defaultPrefs) },
    ]);
  };

  const t = prefs.isDarkMode ? dark : light;

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: '#0B0F1A' }]}>
        <Text style={styles.loadingIcon}>⚙️</Text>
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 16 }} />
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={prefs.isDarkMode ? 'light-content' : 'dark-content'} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* ── Hero Header ── */}
          <View style={styles.hero}>
            <View style={[styles.heroAvatarRing, { borderColor: t.accent }]}>
              <View style={[styles.heroAvatar, { backgroundColor: t.accent }]}>
                <Text style={styles.heroAvatarIcon}>✉️</Text>
              </View>
            </View>
            <View style={styles.heroText}>
              <Text style={[styles.heroTitle, { color: t.text }]}>Settings</Text>
              <Text style={[styles.heroSub, { color: t.muted }]}>Email Automation App</Text>
            </View>
            {saved && (
              <Animated.View style={styles.savedPill}>
                <View style={styles.savedDot} />
                <Text style={styles.savedText}>Saved</Text>
              </Animated.View>
            )}
          </View>

          {/* ── Appearance ── */}
          <SectionLabel label="Appearance" icon="🎨" t={t} />

          <ToggleRow
            icon="🌙"
            iconBg="#7C3AED18"
            label="Dark Mode"
            desc="Easier on the eyes at night"
            value={prefs.isDarkMode}
            onToggle={v => updatePref('isDarkMode', v)}
            accent="#7C3AED"
            t={t}
          />

          {/* ── Preferences ── */}
          <SectionLabel label="Preferences" icon="⚙️" t={t} />

          <ToggleRow
            icon="🔔"
            iconBg="#2563EB18"
            label="Push Notifications"
            desc="Get notified when automations run"
            value={prefs.notifications}
            onToggle={v => updatePref('notifications', v)}
            accent="#2563EB"
            t={t}
          />

          <ToggleRow
            icon="☁️"
            iconBg="#05966918"
            label="Auto-Save"
            desc="Save changes automatically"
            value={prefs.autoSave}
            onToggle={v => updatePref('autoSave', v)}
            accent="#059669"
            t={t}
          />

          {/* ── Language ── */}
          <SectionLabel label="Language & Region" icon="🌍" t={t} />

          <TouchableOpacity
            style={[styles.row, { backgroundColor: t.card, borderColor: t.border }]}
            onPress={() => updatePref('language', prefs.language === 'English' ? 'Swahili' : 'English')}
            activeOpacity={0.75}
          >
            <View style={[styles.iconWrap, { backgroundColor: '#D9770618' }]}>
              <Text style={styles.rowIcon}>🌍</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: t.text }]}>Language</Text>
              <Text style={[styles.rowDesc, { color: t.muted }]}>Tap to switch</Text>
            </View>
            <View style={[styles.langPill, { backgroundColor: t.accent + '18', borderColor: t.accent + '40' }]}>
              <Text style={[styles.langPillText, { color: t.accent }]}>{prefs.language}</Text>
            </View>
          </TouchableOpacity>

          {/* ── About ── */}
          <SectionLabel label="About" icon="ℹ️" t={t} />

          <View style={[styles.aboutCard, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={styles.aboutTop}>
              <View style={[styles.appIconBox, { backgroundColor: '#2563EB' }]}>
                <Text style={styles.appIconText}>✉️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.appName, { color: t.text }]}>Email Automation</Text>
                <Text style={[styles.appTagline, { color: t.muted }]}>AI-powered email management</Text>
              </View>
              <View style={styles.versionPill}>
                <Text style={styles.versionText}>v2.0.0</Text>
              </View>
            </View>
            <View style={[styles.aboutDivider, { backgroundColor: t.border }]} />
            <View style={styles.aboutStats}>
              {[
                { label: 'Compose', icon: '✍️' },
                { label: 'Classify', icon: '🏷️' },
                { label: 'Extract', icon: '🔍' },
                { label: 'Rewrite', icon: '✏️' },
              ].map(s => (
                <View key={s.label} style={styles.aboutStat}>
                  <Text style={styles.aboutStatIcon}>{s.icon}</Text>
                  <Text style={[styles.aboutStatLabel, { color: t.muted }]}>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Danger Zone ── */}
          <SectionLabel label="Account" icon="🔐" t={t} />

          <TouchableOpacity
            style={[styles.row, { backgroundColor: t.card, borderColor: '#EF444418' }]}
            onPress={restoreDefaults}
            activeOpacity={0.75}
          >
            <View style={[styles.iconWrap, { backgroundColor: '#EF444418' }]}>
              <Text style={styles.rowIcon}>↺</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: '#EF4444' }]}>Restore Defaults</Text>
              <Text style={[styles.rowDesc, { color: t.muted }]}>Reset all settings to original</Text>
            </View>
            <Text style={{ color: '#EF4444', fontSize: 18 }}>›</Text>
          </TouchableOpacity>

          {/* ── Footer ── */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: t.muted }]}>Made with ❤️ · Email Automation © 2026</Text>
            <Text style={[styles.footerSub, { color: t.border }]}>Powered by OpenAI</Text>
          </View>

        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub Components ───────────────────────────────────────────────────────────

const SectionLabel = ({ label, icon, t }: { label: string; icon: string; t: typeof dark }) => (
  <View style={styles.sectionLabelRow}>
    <Text style={styles.sectionLabelIcon}>{icon}</Text>
    <Text style={[styles.sectionLabel, { color: t.muted }]}>{label.toUpperCase()}</Text>
  </View>
);

interface ToggleRowProps {
  icon: string;
  iconBg: string;
  label: string;
  desc: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  accent: string;
  t: typeof dark;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ icon, iconBg, label, desc, value, onToggle, accent, t }) => (
  <View style={[styles.row, { backgroundColor: t.card, borderColor: t.border }]}>
    <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
      <Text style={styles.rowIcon}>{icon}</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.rowLabel, { color: t.text }]}>{label}</Text>
      <Text style={[styles.rowDesc, { color: t.muted }]}>{desc}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onToggle}
      trackColor={{ false: '#334155', true: accent }}
      thumbColor="#FFFFFF"
    />
  </View>
);

// ─── Themes ───────────────────────────────────────────────────────────────────

const dark = {
  bg:     '#0B0F1A',
  card:   '#141B2D',
  text:   '#F1F5F9',
  muted:  '#64748B',
  border: '#1E293B',
  accent: '#2563EB',
};

const light = {
  bg:     '#F1F5F9',
  card:   '#FFFFFF',
  text:   '#0F172A',
  muted:  '#64748B',
  border: '#E2E8F0',
  accent: '#2563EB',
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1 },
  centered:{ flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll:  { padding: 20, paddingBottom: 70 },

  // Loading
  loadingIcon: { fontSize: 44, marginBottom: 4 },
  loadingText: { color: '#64748B', marginTop: 12, fontSize: 14, fontWeight: '600' },

  // Hero
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 10,
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  heroAvatarRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroAvatar:     { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  heroAvatarIcon: { fontSize: 24 },
  heroText:       { flex: 1 },
  heroTitle:      { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  heroSub:        { fontSize: 13, marginTop: 3 },

  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#052E16',
    borderWidth: 1,
    borderColor: '#166534',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  savedDot:  { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  savedText: { color: '#22C55E', fontWeight: '700', fontSize: 12 },

  // Section Label
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, marginTop: 8 },
  sectionLabelIcon:{ fontSize: 13 },
  sectionLabel:    { fontSize: 11, fontWeight: '800', letterSpacing: 1.6, textTransform: 'uppercase' },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    marginBottom: 10,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  iconWrap:  { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  rowIcon:   { fontSize: 21 },
  rowLabel:  { fontSize: 15, fontWeight: '700' },
  rowDesc:   { fontSize: 12, marginTop: 2 },

  // Language
  langPill:     { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  langPillText: { fontWeight: '800', fontSize: 13 },

  // About Card
  aboutCard: {
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  aboutTop:      { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  appIconBox:    { width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  appIconText:   { fontSize: 24 },
  appName:       { fontSize: 16, fontWeight: '900' },
  appTagline:    { fontSize: 12, marginTop: 2 },
  versionPill:   { backgroundColor: '#052E16', borderWidth: 1, borderColor: '#166534', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  versionText:   { color: '#22C55E', fontSize: 11, fontWeight: '800' },
  aboutDivider:  { height: 1, marginHorizontal: 18 },
  aboutStats:    { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 16, paddingHorizontal: 10 },
  aboutStat:     { alignItems: 'center', gap: 4 },
  aboutStatIcon: { fontSize: 20 },
  aboutStatLabel:{ fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  // Footer
  footer:     { alignItems: 'center', marginTop: 32, gap: 4 },
  footerText: { fontSize: 12 },
  footerSub:  { fontSize: 11 },
});