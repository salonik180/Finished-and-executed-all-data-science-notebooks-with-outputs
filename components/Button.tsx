import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function ToolButton({ label, onPress }: any) {
  const { colors } = useTheme();

  return (
    <Pressable
      style={[styles.btn, { backgroundColor: colors.primary }]}
      onPress={onPress}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  text: { color: '#fff', fontWeight: '600' },
});
