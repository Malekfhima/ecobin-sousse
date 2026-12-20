import { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { api } from '../lib/api';

const TYPES = ['Bac débordant', 'Couvercle endommagé', 'Odeur persistante', 'Autre'];
const TYPE_MAP: Record<string, string> = {
  'Bac débordant': 'OVERFLOW',
  'Couvercle endommagé': 'DAMAGED',
  'Odeur persistante': 'SMELL',
  'Autre': 'OTHER',
};

export default function ReportScreen() {
  const [step, setStep] = useState(1);
  const [type, setType] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  if (done) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Signalement enregistré</Text>
        <Text style={styles.body}>Merci. L'équipe municipale traitera votre signalement.</Text>
        <TouchableOpacity style={styles.button} onPress={() => { setDone(false); setStep(1); setType(null); setComment(''); }}>
          <Text style={styles.buttonText}>Nouveau signalement</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const submit = async () => {
    setSending(true);
    try {
      await api.post('/api/v1/reports', {
        type: TYPE_MAP[type || 'Autre'],
        description: comment,
      });
      setDone(true);
    } catch (e) {
      Alert.alert('Erreur', 'Envoi impossible. Vérifiez la connexion.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Signaler un problème</Text>
      <Text style={styles.step}>Étape {step} / 3</Text>
      {step === 1 && (
        <>
          <Text style={styles.label}>Quel problème constatez-vous ?</Text>
          {TYPES.map((t) => (
            <TouchableOpacity key={t} style={[styles.option, type === t && styles.optionActive]} onPress={() => setType(t)}>
              <Text style={[styles.optionText, type === t && styles.optionTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
      {step === 2 && (
        <>
          <Text style={styles.label}>Ajouter une photo</Text>
          <TouchableOpacity style={styles.photoBox}>
            <Text style={styles.photoText}>📷 Prendre / choisir une photo</Text>
          </TouchableOpacity>
        </>
      )}
      {step === 3 && (
        <>
          <Text style={styles.label}>Localisation & commentaire</Text>
          <TextInput style={styles.input} value={comment} onChangeText={setComment} placeholder="Décrivez le problème..." multiline />
        </>
      )}
      <View style={styles.nav}>
        {step > 1 && (
          <TouchableOpacity style={styles.secondary} onPress={() => setStep(step - 1)}>
            <Text style={styles.secondaryText}>Retour</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            if (step === 1 && !type) { Alert.alert('Choisir', 'Sélectionnez un type.'); return; }
            if (step < 3) setStep(step + 1);
            else submit();
          }}
          disabled={sending}
        >
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{step < 3 ? 'Suivant' : 'Envoyer'}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  step: { fontSize: 13, color: '#475569', marginBottom: 16 },
  label: { fontSize: 15, fontWeight: '600', color: '#0F172A', marginBottom: 10 },
  option: { backgroundColor: '#fff', padding: 14, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  optionActive: { borderColor: '#16A34A', backgroundColor: '#E7F6EA' },
  optionText: { color: '#0F172A' },
  optionTextActive: { color: '#16A34A', fontWeight: '600' },
  photoBox: { height: 140, backgroundColor: '#E2E8F0', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  photoText: { color: '#475569' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 14, minHeight: 100, textAlignVertical: 'top' },
  nav: { flexDirection: 'row', gap: 8, marginTop: 20 },
  button: { flex: 1, backgroundColor: '#16A34A', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  secondary: { paddingHorizontal: 16, padding: 14, borderRadius: 10, backgroundColor: '#E2E8F0' },
  secondaryText: { color: '#0F172A', fontWeight: '600' },
  body: { fontSize: 15, color: '#475569', textAlign: 'center', marginVertical: 16 },
});