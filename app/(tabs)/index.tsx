import * as DocumentPicker from 'expo-document-picker';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc, doc,
  limit,
  onSnapshot, orderBy,
  query,
  serverTimestamp,
  where
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db, storage } from '../../services/firebase';

export default function AppIndex() {
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [taskRef, setTaskRef] = useState('');

  // --- AUTH STATE (LOGIN/SIGNUP) ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // --- LOGIC: GREETING ---
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  // --- EFFECT: AUTH & DATA ---
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "automation_tasks"), 
      where("userId", "==", user.uid), 
      orderBy("createdAt", "desc"), 
      limit(10)
    );
    const unsubHistory = onSnapshot(q, (snapshot) => {
      setHistory(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.log("Firestore Error:", err));

    return unsubHistory;
  }, [user]);

  // --- HANDLER: AUTH ---
  const handleAuth = async () => {
    if (!email || !password) return Alert.alert("Error", "Fill in all fields");
    setLoading(true);
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e: any) {
      Alert.alert("Auth Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLER: SYNC ---
  const handleSync = async () => {
    if (!taskRef) return Alert.alert("Required", "Enter a Task Reference");
    setIsProcessing(true);
    try {
      await addDoc(collection(db, "automation_tasks"), {
        userId: user.uid,
        reference: taskRef,
        type: "text",
        status: "SYNCED",
        createdAt: serverTimestamp(),
      });
      setTaskRef('');
    } catch (e: any) {
      Alert.alert("Sync Error", e.message);
    } finally { setIsProcessing(false); }
  };

  // --- HANDLER: UPLOAD ---
  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "*/*" });
      if (result.canceled) return;

      setIsProcessing(true);
      const { uri, name, mimeType } = result.assets[0];
      const response = await fetch(uri);
      const blob = await response.blob();

      const storagePath = `aidlink/${user.uid}/${Date.now()}_${name}`;
      const storageRef = ref(storage, storagePath);
      
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);

      await addDoc(collection(db, "automation_tasks"), {
        userId: user.uid,
        reference: name,
        fileUrl: url,
        storagePath: storagePath,
        fileType: mimeType || 'file',
        type: "media",
        createdAt: serverTimestamp(),
      });
      Alert.alert("Success", "Uploaded to Cloud");
    } catch (e: any) {
      Alert.alert("Upload Error", e.message);
    } finally { setIsProcessing(false); }
  };

  const handleDelete = async (itemId: string, storagePath?: string) => {
    try {
      await deleteDoc(doc(db, "automation_tasks", itemId));
      if (storagePath) await deleteObject(ref(storage, storagePath));
    } catch (e: any) { console.log("Delete error", e.message); }
  };

  // --- RENDER: LOADING ---
  if (loading) return <View style={styles.centered}><ActivityIndicator color="#4A90E2" size="large" /></View>;

  // --- RENDER: LOGIN SCREEN ---
  if (!user) {
    return (
      <View style={styles.authContainer}>
        <View style={styles.authCard}>
          <Text style={styles.authTitle}>{isRegistering ? "Create Account" : "Welcome Back"}</Text>
          <Text style={styles.authSubtitle}>Access your Aidlink resources</Text>
          
          <TextInput 
            style={styles.authInput} 
            placeholder="Email Address" 
            value={email} 
            onChangeText={setEmail}
            autoCapitalize="none"
          />
          <TextInput 
            style={styles.authInput} 
            placeholder="Password" 
            value={password} 
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth}>
            <Text style={styles.btnText}>{isRegistering ? "Sign Up" : "Sign In"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsRegistering(!isRegistering)}>
            <Text style={styles.switchText}>
              {isRegistering ? "Already have an account? Sign In" : "New here? Create an Account"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // --- RENDER: DASHBOARD ---
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.greetingText}>{getGreeting()},</Text>
        <Text style={styles.title}>Aidlink Hub</Text>
        <Text style={styles.subtitle}>{user.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Live Cloud Insights</Text>
        <View style={styles.graphContainer}>
          <View style={[styles.bar, { height: 40 }]} />
          <View style={[styles.bar, { height: 75, backgroundColor: '#4A90E2' }]} />
          <View style={[styles.bar, { height: 55 }]} />
          <View style={[styles.bar, { height: 95, backgroundColor: '#4A90E2' }]} />
          <View style={[styles.bar, { height: 35 }]} />
        </View>
        <Text style={styles.infoText}>Cloud Status: <Text style={{color: '#2ECC71'}}>ACTIVE</Text></Text>
      </View>

      <View style={styles.card}>
        <TextInput 
          style={styles.input} 
          placeholder="New Task Reference..." 
          value={taskRef} 
          onChangeText={setTaskRef} 
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSync} disabled={isProcessing}>
          {isProcessing ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>🚀 Sync Task</Text>}
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleUpload} disabled={isProcessing}>
          <Text style={styles.btnText}>📁 Upload Media</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.historySection}>
        <Text style={styles.cardTitle}>File Manager & History</Text>
        {history.map((item) => (
          <View key={item.id} style={styles.historyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fileTitle} numberOfLines={1}>{item.reference}</Text>
              <Text style={styles.fileDate}>{item.type === 'media' ? 'Media File' : 'System Log'}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {item.fileUrl && (
                <TouchableOpacity style={styles.viewBtn} onPress={() => Linking.openURL(item.fileUrl)}>
                  <Text style={styles.viewBtnText}>VIEW</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => handleDelete(item.id, item.storagePath)} style={styles.deleteBtn}>
                <Text style={styles.deleteIcon}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      <TouchableOpacity onPress={() => signOut(auth)} style={styles.logoutBtn}>
        <Text style={{color: '#EF4444', fontWeight: 'bold'}}>Secure Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#F8FAFC', flexGrow: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // --- AUTH STYLES ---
  authContainer: { flex: 1, backgroundColor: '#4A90E2', justifyContent: 'center', padding: 20 },
  authCard: { backgroundColor: '#fff', padding: 30, borderRadius: 28, elevation: 10 },
  authTitle: { fontSize: 26, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  authSubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 25 },
  authInput: { backgroundColor: '#F1F5F9', padding: 15, borderRadius: 12, marginBottom: 15, fontSize: 16 },
  switchText: { textAlign: 'center', marginTop: 20, color: '#4A90E2', fontWeight: '600' },
  // --- DASHBOARD STYLES ---
  header: { marginTop: 40, marginBottom: 25 },
  greetingText: { fontSize: 13, color: '#4A90E2', fontWeight: 'bold', textTransform: 'uppercase' },
  title: { fontSize: 34, fontWeight: '900', color: '#1E293B', letterSpacing: -1 },
  subtitle: { color: '#64748B', fontSize: 13 },
  card: { backgroundColor: '#fff', padding: 22, borderRadius: 24, marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 15 },
  graphContainer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 80, marginBottom: 15 },
  bar: { width: 32, backgroundColor: '#E2E8F0', borderRadius: 8 },
  infoText: { textAlign: 'center', fontSize: 12, fontWeight: 'bold', color: '#64748B' },
  input: { borderBottomWidth: 1, borderColor: '#F1F5F9', padding: 12, marginBottom: 20, fontSize: 16 },
  primaryBtn: { backgroundColor: '#4A90E2', padding: 16, borderRadius: 16, alignItems: 'center', marginBottom: 10 },
  secondaryBtn: { backgroundColor: '#1E293B', padding: 16, borderRadius: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  historySection: { marginTop: 10 },
  historyRow: { backgroundColor: '#fff', padding: 16, borderRadius: 18, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fileTitle: { fontWeight: '700', color: '#1E293B', fontSize: 14 },
  fileDate: { fontSize: 11, color: '#94A3B8' },
  viewBtn: { backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginRight: 10 },
  viewBtnText: { color: '#4A90E2', fontSize: 10, fontWeight: '900' },
  deleteBtn: { padding: 5 },
  deleteIcon: { color: '#CBD5E1', fontSize: 18 },
  logoutBtn: { marginVertical: 40, alignItems: 'center' }
});