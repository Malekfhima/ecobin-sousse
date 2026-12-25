import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';
import type { IconName } from './button';

interface ErrorBoxProps {
  message: string | null;
  onRetry?: () => void;
  /** Remplace « Réessayer », par exemple « Réglages ». */
  retryLabel?: string;
}

export function ErrorBox({ message, onRetry, retryLabel = 'Réessayer' }: ErrorBoxProps) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && (
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={12}>
          <Text style={[styles.errorText, styles.bold]}>{retryLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={26} color={colors.primary} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={[styles.muted, styles.center]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  error: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 12, borderRadius: radius.sm, backgroundColor: colors.dangerSoft },
  errorText: { flexShrink: 1, fontSize: 14, color: colors.danger },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
});
