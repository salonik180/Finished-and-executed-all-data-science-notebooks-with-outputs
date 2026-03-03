import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function DashboardScreen({
  uid, email, onLogout
}: {
  uid: string; email: string; onLogout: () => void;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🤖 Dashboard</Text>
      <Text style={styles.sub}>Logged in as</Text>
      <Text style={styles.email}>{email}</Text>

      {/* Add your dashboard content here */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>✅ Connected</Text>
        <Text style={styles.cardText}>Firebase + OpenAI ready</Text>
      </View>

      <TouchableOpacity style={styles.logout} onPress={onLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#0f0f0f', padding: 24, paddingTop: 60 },
  title:      { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 4 },
  sub:        { color: '#888', fontSize: 14, marginTop: 16 },
  email:      { color: '#6C63FF', fontSize: 16, fontWeight: '600', marginBottom: 24 },
  card:       { backgroundColor: '#1a1a1a', borderRadius: 14, padding: 20, marginBottom: 16 },
  cardTitle:  { color: '#fff', fontWeight: '700', fontSize: 16, marginBottom: 4 },
  cardText:   { color: '#aaa', fontSize: 14 },
  logout:     { marginTop: 'auto', backgroundColor: '#2a2a2a', borderRadius: 10, padding: 16, alignItems: 'center' },
  logoutText: { color: '#ff4d4d', fontWeight: '700', fontSize: 15 },
});