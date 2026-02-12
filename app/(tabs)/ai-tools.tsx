import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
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
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../services/firebase';

/* ============================
   Types
============================ */

interface MediaFile {
  id: string;
  reference: string;
  fileType?: string;
}

interface AIResult {
  id: string;
  fileId: string;
  status: 'processing' | 'completed' | 'failed';
  resultText?: string;
}

/* ============================
   Component
============================ */

export default function AIToolsTab() {
  const [user, setUser] = useState<User | null>(null);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [results, setResults] = useState<AIResult[]>([]);
  const [loading, setLoading] = useState(true);

  /* ============================
     Load User + Files + Results
  ============================ */
  useEffect(() => {
    let unsubFiles: any;
    let unsubResults: any;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);

      if (!u) {
        setFiles([]);
        setResults([]);
        setLoading(false);
        return;
      }

      /* 🔹 MEDIA FILES */
      const filesQuery = query(
        collection(db, 'automation_tasks'),
        where('userId', '==', u.uid),
        where('type', '==', 'media'),
        orderBy('createdAt', 'desc')
      );

      unsubFiles = onSnapshot(filesQuery, (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MediaFile, 'id'>),
        }));
        setFiles(data);
        setLoading(false);
      });

      /* 🔹 AI RESULTS */
      const resultsQuery = query(
        collection(db, 'ai_results'),
        where('userId', '==', u.uid),
        orderBy('timestamp', 'desc')
      );

      unsubResults = onSnapshot(resultsQuery, (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AIResult, 'id'>),
        }));
        setResults(data);
      });
    });

    return () => {
      unsubAuth();
      unsubFiles && unsubFiles();
      unsubResults && unsubResults();
    };
  }, []);

  /* ============================
     Run AI Analysis
  ============================ */
  const runAIAnalysis = async (file: MediaFile) => {
    if (!user) return;

    // Prevent duplicate processing
    const existing = results.find(
      (r) => r.fileId === file.id && r.status === 'processing'
    );

    if (existing) {
      Alert.alert('Already Processing', 'AI is already analyzing this file.');
      return;
    }

    try {
      await addDoc(collection(db, 'ai_results'), {
        userId: user.uid,
        fileId: file.id,
        fileName: file.reference,
        toolType: 'vision_ai', // scalable
        status: 'processing',
        timestamp: serverTimestamp(),
      });

      Alert.alert(
        'AI Started',
        `Aidlink AI is analyzing ${file.reference}.`
      );
    } catch (error: any) {
      Alert.alert('AI Error', error.message);
    }
  };

  /* ============================
     Helpers
  ============================ */
  const getFileResult = (fileId: string) =>
    results.find((r) => r.fileId === fileId);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>AI Processing Engine</Text>

      {files.length === 0 ? (
        <Text style={styles.emptyText}>
          Upload media files to activate AI tools.
        </Text>
      ) : (
        files.map((file) => {
          const result = getFileResult(file.id);

          return (
            <View key={file.id} style={styles.fileCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fileName}>{file.reference}</Text>
                <Text style={styles.fileMeta}>{file.fileType}</Text>

                {result && (
                  <Text
                    style={[
                      styles.statusText,
                      result.status === 'completed' && { color: 'green' },
                      result.status === 'failed' && { color: 'red' },
                    ]}
                  >
                    Status: {result.status}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={styles.analyzeBtn}
                onPress={() => runAIAnalysis(file)}
              >
                <Text style={styles.analyzeText}>ANALYZE</Text>
              </TouchableOpacity>
            </View>
          );
        })
      )}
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
  fileCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileName: { fontWeight: '700', color: '#1E293B' },
  fileMeta: { fontSize: 11, color: '#94A3B8' },
  statusText: { fontSize: 12, marginTop: 4 },
  analyzeBtn: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  analyzeText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#94A3B8' },
});
