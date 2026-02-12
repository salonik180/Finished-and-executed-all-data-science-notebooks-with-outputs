import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface DashboardCardProps {
  title: string;
  value: number | string;
}

export default function DashboardCard({ title, value }: DashboardCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    margin: 5,
    borderRadius: 12,
    alignItems: 'center',
    // Android shadow
    elevation: 3,
    // iOS shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  title: { fontSize: 16, color: '#555', marginBottom: 10 },
  value: { fontSize: 24, fontWeight: 'bold', color: '#333' },
});
