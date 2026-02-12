import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function SectionHeader({ title }: any) {
  const { colors } = useTheme();

  return (
    <Text style={[styles.text, { color: colors.text }]}>{title}</Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 22,
    fontWeight: '700',
    marginVertical: 12,
  },
});
