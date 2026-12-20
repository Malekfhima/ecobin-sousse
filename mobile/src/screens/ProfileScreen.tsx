import { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const ITEMS: { label: string; icon: any; color?: string }[] = [
  { label: 'Modifier le profil', icon: 'person-outline' },
  { label: 'Changer de quartier', icon: 'location-outline' },
  { label: 'Notifications', icon: 'notifications-outline' },
  { label: 'Aide & support', icon: 'help-circle-outline' },
  { label: 'Déconnexion', icon: 'log-out-outline', color: '#DC2626' },
];

export default function ProfileScreen() {
  const [modalVisible, setModalVisible] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [loading, setLoading] = useState(false);

  const changePassword = async () => {
    if (!current || !next) { Alert.alert('Erreur', 'Veuillez remplir tous les champs.'); return; }
    setLoading(true);
    try {
      await api.post('/api/v1/auth/change-password', { current_password: current, new_password: next });
      Alert.alert('Succès', 'Mot de passe modifié.');
      setModalVisible(false);
      setCurrent('');
      setNext('');
    } catch (e) {
      Alert.alert('Erreur', 'Mot de passe actuel incorrect ou serveur indisponible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>KBA</Text>
        </View>
        <Text style={styles.name}>Karim Ben Ali</Text>
        <Text style={styles.meta}>karim.benali@sousse.tn • Sahloul</Text>
      </View>
      <TouchableOpacity style={styles.row} onPress={() => setModalVisible(true)}>
        <Ionicons name="key-outline" size={20} color="#16A34A" style={styles.rowIcon} />
        <Text style={styles.rowText}>Changer le mot de passe</Text>
        <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
      </TouchableOpacity>
      {ITEMS.map((it) => (
        <TouchableOpacity key={it.label} style={styles.row}>
          <Ionicons name={it.icon} size={20} color={it.color ?? '#16A34A'} style={styles.rowIcon} />
          <Text style={[styles.rowText, it.color ? { color: it.color } : null]}>{it.label}</Text>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </TouchableOpacity>
      ))}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Changer le mot de passe</Text>
            <TextInput style={styles.input} value={current} onChangeText={setCurrent} placeholder="Mot de passe actuel" secureTextEntry />
            <TextInput style={styles.input} value={next} onChangeText={setNext} placeholder="Nouveau mot de passe" secureTextEntry />
            <TouchableOpacity style={styles.button} onPress={changePassword} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Valider</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  header: { alignItems: 'center', marginBottom: 20 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 20 },
  name: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  meta: { fontSize: 13, color: '#475569', marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0', gap: 12 },
  rowIcon: { width: 22 },
  rowText: { flex: 1, color: '#0F172A', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, marginBottom: 10, fontSize: 15 },
  button: { backgroundColor: '#16A34A', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  cancelBtn: { marginTop: 8, alignItems: 'center', padding: 10 },
  cancelText: { color: '#64748B', fontWeight: '600' },
});