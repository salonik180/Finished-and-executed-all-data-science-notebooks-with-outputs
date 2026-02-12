import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../services/firebase';

/* ============================
   Types
============================ */
interface AutomationRule {
  id: string;
  name: string;
  triggerType: string;
  actionType: string;
  active: boolean;
  lastRun?: any;
}

interface AutomationTask {
  id: string;
  reference?: string;
  createdAt?: any;
}

/* ============================
   Component
============================ */
export default function AutomationsTab() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [recentTasks, setRecentTasks] = useState<AutomationTask[]>([]);

  const [newRuleName, setNewRuleName] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    let unsubRules: any;
    let unsubTasks: any;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);

      if (!u) {
        setLoading(false);
        return;
      }

      const uid = u.uid;

      /* 🔹 RULES LISTENER */
      const rulesQuery = query(
        collection(db, 'automations'),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc')
      );

      unsubRules = onSnapshot(rulesQuery, (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AutomationRule, 'id'>),
        }));
        setAutomations(data);
      });

      /* 🔹 RECENT TASKS */
      const tasksQuery = query(
        collection(db, 'automation_tasks'),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(5)
      );

      unsubTasks = onSnapshot(tasksQuery, (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AutomationTask, 'id'>),
        }));
        setRecentTasks(data);
      });

      setLoading(false);
    });

    return () => {
      unsubAuth();
      unsubRules && unsubRules();
      unsubTasks && unsubTasks();
    };
  }, []);

  /* ============================
     Create Rule
  ============================ */
  const createRule = async () => {
    if (!newRuleName.trim()) {
      Alert.alert('Validation', 'Please enter workflow name.');
      return;
    }

    if (!user) return;

    try {
      await addDoc(collection(db, 'automations'), {
        userId: user.uid,
        name: newRuleName,
        triggerType: 'manual',
        actionType: 'notify_admin',
        active: isActive,
        createdAt: serverTimestamp(),
        lastRun: null,
      });

      setNewRuleName('');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  /* ============================
     Toggle Active State
  ============================ */
  const toggleRule = async (rule: AutomationRule) => {
    await addDoc(collection(db, 'automation_tasks'), {
      userId: user?.uid,
      reference: `Rule ${rule.name} toggled`,
      createdAt: serverTimestamp(),
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={{ marginTop: 10 }}>Connecting to Cloud Engine...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Business Automations</Text>

      {/* SYSTEM ACTIVITY */}
      <View style={styles.statusPanel}>
        <Text style={styles.panelTitle}>RECENT ACTIVITY</Text>

        {recentTasks.length === 0 ? (
          <Text style={styles.statusText}>No recent executions.</Text>
        ) : (
          recentTasks.map((task) => (
            <Text key={task.id} style={styles.statusText}>
              • {task.reference}
            </Text>
          ))
        )}
      </View>

      {/* CREATE RULE */}
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          placeholder="Workflow Name (e.g. Auto Email Clients)"
          value={newRuleName}
          onChangeText={setNewRuleName}
        />

        <View style={styles.row}>
          <Text>Active</Text>
          <Switch value={isActive} onValueChange={setIsActive} />
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={createRule}>
          <Text style={styles.addBtnText}>Create Automation</Text>
        </TouchableOpacity>
      </View>

      {/* RULES LIST */}
      {automations.map((rule) => (
        <View key={rule.id} style={styles.ruleCard}>
          <View>
            <Text style={styles.ruleName}>{rule.name}</Text>
            <Text style={styles.ruleMeta}>
              Trigger: {rule.triggerType} | Action: {rule.actionType}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => deleteDoc(doc(db, 'automations', rule.id))}
          >
            <Text style={{ color: '#EF4444' }}>Delete</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

/* ============================
   Styles
============================ */
const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#F8FAFC', flexGrow: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '900', marginTop: 40, marginBottom: 20 },
  statusPanel: {
    backgroundColor: '#1E293B',
    padding: 20,
    borderRadius: 20,
    marginBottom: 20,
  },
  panelTitle: { color: '#94A3B8', fontSize: 12, marginBottom: 10 },
  statusText: { color: '#fff', fontSize: 13, marginBottom: 6 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 20 },
  input: {
    backgroundColor: '#F1F5F9',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  addBtn: {
    backgroundColor: '#4A90E2',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: 'bold' },
  ruleCard: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 20,
    marginTop: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ruleName: { fontWeight: '700' },
  ruleMeta: { fontSize: 12, color: '#64748B' },
});
