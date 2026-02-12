import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../services/firebase';

/* ============================
   Types
============================ */
interface UserPreferences {
  isDarkMode: boolean;
  notifications: boolean;
  autoSave: boolean;
  language: 'English' | 'Swahili';
}

/* ============================
   Default Preferences
============================ */
const defaultPrefs: UserPreferences = {
  isDarkMode: false,
  notifications: true,
  autoSave: true,
  language: 'English',
};

export default function Settings() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState<UserPreferences>(defaultPrefs);

  /* ============================
     Load User & Settings
  ============================ */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const snap = await getDoc(doc(db, 'userSettings', currentUser.uid));
          if (snap.exists()) {
            setPrefs({ ...defaultPrefs, ...snap.data() });
          }
        } catch (error) {
          console.error('Failed to load settings:', error);
        }
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  /* ============================
     Update Preference
  ============================ */
  const updatePref = async <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    const updatedPrefs = { ...prefs, [key]: value };
    setPrefs(updatedPrefs);

    if (!user) return;

    try {
      await setDoc(
        doc(db, 'userSettings', user.uid),
        {
          ...updatedPrefs,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  /* ============================
     Restore Defaults
  ============================ */
  const restoreDefaults = () => {
    Alert.alert(
      'Restore Defaults',
      'Are you sure you want to reset all settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => updatePref('isDarkMode', defaultPrefs.isDarkMode),
        },
      ]
    );

    setPrefs(defaultPrefs);
  };

  const theme = prefs.isDarkMode ? darkTheme : lightTheme;

  if (loading) {
    return (
      <View style={[styles.centered, theme.bg]}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  return (
    <View style={[styles.container, theme.bg]}>
      <StatusBar
        barStyle={prefs.isDarkMode ? 'light-content' : 'dark-content'}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.header, theme.text]}>Settings</Text>

        {/* Toggles */}
        <SettingRow
          label="Dark Mode"
          value={prefs.isDarkMode}
          onToggle={(v) => updatePref('isDarkMode', v)}
          theme={theme}
        />

        <SettingRow
          label="Push Notifications"
          value={prefs.notifications}
          onToggle={(v) => updatePref('notifications', v)}
          theme={theme}
        />

        <SettingRow
          label="Cloud Auto-Save"
          value={prefs.autoSave}
          onToggle={(v) => updatePref('autoSave', v)}
          theme={theme}
        />

        {/* Language */}
        <TouchableOpacity
          style={[styles.card, theme.card]}
          onPress={() =>
            updatePref(
              'language',
              prefs.language === 'English' ? 'Swahili' : 'English'
            )
          }
        >
          <Text style={[styles.label, theme.text]}>Language</Text>
          <Text style={styles.valueText}>{prefs.language}</Text>
        </TouchableOpacity>

        {/* Restore */}
        <TouchableOpacity style={styles.dangerBtn} onPress={restoreDefaults}>
          <Text style={styles.dangerText}>Restore Defaults</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

/* ============================
   Reusable Row Component
============================ */
interface SettingRowProps {
  label: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  theme: any;
}

const SettingRow: React.FC<SettingRowProps> = ({
  label,
  value,
  onToggle,
  theme,
}) => (
  <View style={[styles.card, theme.card]}>
    <Text style={[styles.label, theme.text]}>{label}</Text>
    <Switch
      value={value}
      onValueChange={onToggle}
      trackColor={{ true: '#4A90E2' }}
    />
  </View>
);

/* ============================
   Themes
============================ */
const lightTheme = {
  bg: { backgroundColor: '#F8FAFC' },
  text: { color: '#1E293B' },
  card: { backgroundColor: '#FFFFFF' },
};

const darkTheme = {
  bg: { backgroundColor: '#0F172A' },
  text: { color: '#F8FAFC' },
  card: { backgroundColor: '#1E293B' },
};

/* ============================
   Styles
============================ */
const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, paddingTop: 60 },
  header: { fontSize: 32, fontWeight: '900', marginBottom: 25 },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
    elevation: 2,
  },
  label: { fontSize: 16, fontWeight: '600' },
  valueText: { color: '#4A90E2', fontWeight: 'bold' },
  dangerBtn: { marginTop: 20, alignItems: 'center', padding: 15 },
  dangerText: { color: '#EF4444', fontWeight: 'bold' },
});
