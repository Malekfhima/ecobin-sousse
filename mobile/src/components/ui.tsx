import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View,
  type FlatListProps, type TextInputProps, type ViewProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import type { Tone } from '../lib/labels';
import { colors, radius } from '../theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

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

export const Card = ({ style, ...props }: ViewProps) => <View style={[styles.card, style]} {...props} />;

export function Badge({ tone }: { tone: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.badgeText, { color: tone.color }]}>{tone.label}</Text>
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'link';
  loading?: boolean;
  disabled?: boolean;
  grow?: boolean;
}

export function Button({ label, onPress, icon, variant = 'primary', loading, disabled, grow }: ButtonProps) {
  const color = variant === 'primary' ? colors.onColor : variant === 'link' ? colors.primary : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], grow && styles.flex, (pressed || disabled) && styles.dimmed]}
    >
      {loading ? <ActivityIndicator color={color} /> : (
        <>
          {icon && <Ionicons name={icon} size={20} color={color} />}
          <Text style={[styles.buttonText, { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed && styles.dimmed]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.placeholder} style={[styles.input, style]} {...props} />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string | null; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && (
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={12}>
          <Text style={[styles.errorText, styles.bold]}>Réessayer</Text>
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

interface ListProps<T> extends Omit<FlatListProps<T>, 'data' | 'refreshing'> {
  list: { items: T[] | null; error: string | null; refreshing: boolean; refresh: () => void };
  empty: React.ComponentProps<typeof Empty>;
}

/** Liste avec chargement, erreur, liste vide et « tirer pour actualiser ». */
export function List<T extends { id: string }>({ list, empty, ...props }: ListProps<T>) {
  if (!list.items && !list.error) return <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />;
  return (
    <>
      <ErrorBox message={list.error} onRetry={list.refresh} />
      <FlatList
        data={list.items ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} />}
        ListEmptyComponent={list.items ? <Empty {...empty} /> : undefined}
        {...props}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
  titleBox: { paddingTop: 16, paddingBottom: 12, gap: 4 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  button: { minHeight: 50, paddingHorizontal: 18, borderRadius: radius.md, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  link: { backgroundColor: 'transparent' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  dimmed: { opacity: 0.6 },
  iconButton: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted },
  input: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, fontSize: 16, color: colors.text },
  error: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 12, borderRadius: radius.sm, backgroundColor: colors.dangerSoft },
  errorText: { flexShrink: 1, fontSize: 14, color: colors.danger },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
  loader: { marginTop: 48 },
  list: { gap: 10, paddingBottom: 24 },
});
