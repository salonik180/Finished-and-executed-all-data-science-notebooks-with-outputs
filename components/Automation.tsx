import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function AutomationItem({ name }: any) {
  const { colors } = useTheme();

  return (
    <View style={[styles.item, { backgroundColor: colors.card }]}>
      <Text style={{ color: colors.text }}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
});
