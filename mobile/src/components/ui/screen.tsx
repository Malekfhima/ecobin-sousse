import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme';

/** `edges` : le bas est deja protege par la barre d'onglets ou l'en-tete selon l'ecran. */
export function Screen({ children, edges = ['top'] }: { children: React.ReactNode; edges?: Edge[] }) {
  return (
    <SafeAreaView edges={edges} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Title({ children, subtitle }: { children: string; subtitle?: string }) {
  return (
    <View style={styles.titleBox}>
      <Text accessibilityRole="header" style={styles.title}>{children}</Text>
      {subtitle && <Text style={styles.muted}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
  titleBox: { paddingTop: 16, paddingBottom: 12, gap: 4 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
