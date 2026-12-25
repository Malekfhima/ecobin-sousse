import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Button, Card, ErrorBox, Field, Screen, Title } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { getPosition, type Position } from '@/lib/location';
import { REPORT_TYPES } from '@/lib/labels';
import { canOpenSettings, openSettings, PermissionError } from '@/lib/permissions';
import { colors, radius } from '@/theme';
import type { Report, ReportType, TabParams } from '@/types';

const PICKER: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
const STEPS = 3;

function buildForm(data: { type: ReportType; description: string; binId?: string; position: Position | null; photo: ImagePicker.ImagePickerAsset | null }) {
  const form = new FormData();
  form.append('type', data.type);
  if (data.description.trim()) form.append('description', data.description.trim());
  if (data.binId) form.append('bin_id', data.binId);
  if (data.position) {
    form.append('lat', String(data.position.lat));
    form.append('lng', String(data.position.lng));
  }
  if (data.photo) {
    // Le fetch d'Expo refuse l'ancien format { uri, name, type } : il lui faut un vrai fichier.
    const file = Platform.OS === 'web' ? data.photo.file! : (new File(data.photo.uri) as unknown as Blob);
    form.append('photo', file);
  }
  return form;
}

export default function ReportScreen({ route, navigation }: BottomTabScreenProps<TabParams, 'Signaler'>) {
  const binId = route.params?.binId;
  const [step, setStep] = useState(1);
  const [type, setType] = useState<ReportType | null>(null);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState<Position | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Report | null>(null);

  const reset = () => {
    setStep(1);
    setType(null);
    setPhoto(null);
    setDescription('');
    setPosition(null);
    setError(null);
    setSent(null);
  };
  // Un autre bac choisi depuis la liste demarre un nouveau signalement.
  useEffect(() => {
    if (binId) reset();
  }, [binId]);

  const attempt = async (action: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
      setBlocked(e instanceof PermissionError && e.blocked && canOpenSettings);
    } finally {
      setBusy(false);
    }
  };

  const pick = (source: 'camera' | 'library') =>
    attempt(async () => {
      if (source === 'camera') {
        const { granted, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) throw new PermissionError('Appareil photo refusé. Autorisez-le pour prendre une photo.', !canAskAgain);
      }
      const result = await (source === 'camera' ? ImagePicker.launchCameraAsync(PICKER) : ImagePicker.launchImageLibraryAsync(PICKER));
      if (!result.canceled) setPhoto(result.assets[0]);
    });

  const submit = () =>
    attempt(async () => {
      const { data } = await api.post<{ data: Report }>('/reports', buildForm({ type: type!, description, binId, position, photo }));
      setSent(data);
      navigation.setParams({ binId: undefined });
    });

  if (sent) {
    return (
      <Screen>
        <View style={styles.done}>
          <View style={styles.doneIcon}><Ionicons name="checkmark" size={44} color={colors.primary} /></View>
          <Text accessibilityRole="header" style={styles.doneTitle}>Signalement envoyé</Text>
          <Text style={styles.text}>Merci ! Votre numéro de suivi est {sent.tracking_number}.</Text>
        </View>
        <View style={styles.footerColumn}>
          <Button label="Suivre mes signalements" onPress={() => { reset(); navigation.navigate('Suivi'); }} />
          <Button label="Nouveau signalement" variant="link" onPress={reset} />
        </View>
      </Screen>
    );
  }

  const next = () => {
    setError(null);
    if (step < STEPS) setStep(step + 1);
    else void submit();
  };

  return (
    <Screen>
      <Title subtitle={`Étape ${step} sur ${STEPS}`}>Signaler un problème</Title>
      <View style={styles.progress}>
        {Array.from({ length: STEPS }, (_, i) => <View key={i} style={[styles.bar, i < step && styles.barActive]} />)}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ErrorBox message={error} onRetry={blocked ? openSettings : undefined} retryLabel="Réglages" />
        {binId && (
          <Card style={styles.bin}>
            <Text style={styles.binText}>Bac concerné : {binId}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Ne pas lier de bac" hitSlop={12} onPress={() => navigation.setParams({ binId: undefined })}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </Card>
        )}

        {step === 1 && (
          <View accessibilityRole="radiogroup" style={styles.group}>
            <Text style={styles.label}>Quel problème constatez-vous ?</Text>
            {(Object.keys(REPORT_TYPES) as ReportType[]).map((t) => (
              <Pressable
                key={t}
                accessibilityRole="radio"
                accessibilityState={{ checked: type === t }}
                onPress={() => setType(t)}
                style={[styles.option, type === t && styles.optionActive]}
              >
                <Ionicons name={type === t ? 'radio-button-on' : 'radio-button-off'} size={22} color={type === t ? colors.primary : colors.placeholder} />
                <Text style={styles.optionText}>{REPORT_TYPES[t]}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {step === 2 && (
          <View style={styles.group}>
            <Text style={styles.label}>Ajoutez une photo (facultatif)</Text>
            {photo && <Image source={{ uri: photo.uri }} accessibilityLabel="Photo choisie" style={styles.photo} />}
            <Button icon="camera-outline" variant="secondary" label={photo ? 'Reprendre une photo' : 'Prendre une photo'} disabled={busy} onPress={() => pick('camera')} />
            <Button icon="image-outline" variant="secondary" label="Choisir dans la galerie" disabled={busy} onPress={() => pick('library')} />
            {photo && <Button variant="link" label="Retirer la photo" onPress={() => setPhoto(null)} />}
          </View>
        )}

        {step === 3 && (
          <View style={styles.group}>
            <Field label="Description (facultatif)" placeholder="Décrivez le problème" multiline maxLength={2000} style={styles.textarea} value={description} onChangeText={setDescription} />
            <Text style={styles.label}>Position</Text>
            {position ? (
              <Card style={styles.bin}>
                <Ionicons name="location" size={20} color={colors.primary} />
                <Text style={styles.binText}>Votre position est jointe</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Retirer ma position" hitSlop={12} onPress={() => setPosition(null)}>
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </Pressable>
              </Card>
            ) : (
              <Button icon="location-outline" variant="secondary" label="Joindre ma position" disabled={busy} onPress={() => attempt(async () => setPosition(await getPosition()))} />
            )}
          </View>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {step > 1 && <Button label="Retour" variant="secondary" disabled={busy} onPress={() => { setError(null); setStep(step - 1); }} />}
        <Button grow label={step < STEPS ? 'Suivant' : 'Envoyer'} loading={busy && step === STEPS} disabled={!type || busy} onPress={next} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  barActive: { backgroundColor: colors.primary },
  content: { gap: 14, paddingBottom: 16 },
  group: { gap: 10 },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  text: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  option: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionText: { fontSize: 15, fontWeight: '500', color: colors.text },
  photo: { width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.muted },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  bin: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  binText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  footer: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  footerColumn: { gap: 4, paddingVertical: 12 },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 16 },
  doneIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
});
