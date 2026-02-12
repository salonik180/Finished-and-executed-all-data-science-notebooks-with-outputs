import { StyleSheet, Text, TouchableOpacity } from 'react-native';

export default function TaskButton({ text, onPress }) {
  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <Text style={styles.text}>{text}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#4e91f9',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  text: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
