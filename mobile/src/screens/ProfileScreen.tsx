import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Button, Card, ErrorBox, Field, Screen, type IconName } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { useSession } from '../lib/session';
import { colors, radius } from '../theme';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, logout } = useSession();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  if (!user) return null;
  const initials = user.name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
          <Text accessibilityRole="header" style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
        {changed && <Text accessibilityRole="alert" style={styles.success}>Mot de passe modifié.</Text>}
        <Row icon="notifications-outline" label="Notifications" onPress={() => navigation.navigate('Notifications')} />
        <Row icon="calendar-outline" label="Jours de passage" onPress={() => navigation.navigate('Jours')} />
        <Row icon="key-outline" label="Changer le mot de passe" onPress={() => { setChanged(false); setPasswordOpen(true); }} />
        <Row icon="log-out-outline" label="Déconnexion" danger onPress={logout} />
      </ScrollView>
      {passwordOpen && (
        <PasswordModal
          onClose={() => setPasswordOpen(false)}
          onDone={() => {
            setPasswordOpen(false);
            setChanged(true);
          }}
        />
      )}
    </Screen>
  );
}

function Row({ icon, label, danger, onPress }: { icon: IconName; label: string; danger?: boolean; onPress: () => void }) {
  const color = danger ? colors.danger : colors.primary;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>
      <Card style={styles.row}>
        <Ionicons name={icon} size={22} color={color} />
        <Text style={[styles.rowText, danger && { color }]}>{label}</Text>
        {!danger && <Ionicons name="chevron-forward" size={18} color={colors.placeholder} />}
      </Card>
    </Pressable>
  );
}

function PasswordModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!current || next.length < 6) return setError('Le nouveau mot de passe doit faire 6 caractères minimum.');
    setLoading(true);
    try {
      await api.post('/auth/change-password', { current_password: current, new_password: next });
      onDone();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modal}>
          <Text accessibilityRole="header" style={styles.name}>Changer le mot de passe</Text>
          <ErrorBox message={error} />
          <Field label="Mot de passe actuel" secureTextEntry autoCapitalize="none" value={current} onChangeText={setCurrent} />
          <Field label="Nouveau mot de passe" hint="6 caractères minimum." secureTextEntry autoCapitalize="none" value={next} onChangeText={setNext} />
          <Button label="Valider" loading={loading} onPress={submit} />
          <Button label="Annuler" variant="link" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10, paddingBottom: 24 },
  header: { alignItems: 'center', gap: 4, paddingVertical: 24 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  avatarText: { color: colors.onColor, fontWeight: '700', fontSize: 24 },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  email: { fontSize: 14, color: colors.textMuted },
  success: { padding: 14, borderRadius: radius.sm, backgroundColor: colors.primarySoft, color: colors.primary, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54 },
  rowText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  overlay: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(15,23,42,0.6)' },
  modal: { gap: 14, padding: 20, borderRadius: radius.lg, backgroundColor: colors.surface },
});
