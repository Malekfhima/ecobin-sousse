import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import type { Tone } from '@/lib/labels';
import { colors, radius } from '@/theme';

export const Card = ({ style, ...props }: ViewProps) => <View style={[styles.card, style]} {...props} />;

export function Badge({ tone }: { tone: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.badgeText, { color: tone.color }]}>{tone.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
