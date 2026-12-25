import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Screen, type IconName } from '../components/ui';
import { useSession } from '../lib/session';
import { colors } from '../theme';

const SLIDES: Array<{ icon: IconName; title: string; body: string }> = [
  { icon: 'map-outline', title: 'Trouvez un bac libre autour de vous', body: 'Localisez les bacs disponibles près de chez vous, en temps réel.' },
  { icon: 'camera-outline', title: 'Signalez un problème en 3 étapes', body: 'Bac débordant, endommagé ou odeur : une photo suffit.' },
  { icon: 'notifications-outline', title: 'Suivez vos signalements', body: 'Vous êtes prévenu quand la municipalité les traite.' },
];

export default function OnboardingScreen() {
  const { finishOnboarding } = useSession();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.content}>
        <View style={styles.icon}><Ionicons name={slide.icon} size={56} color={colors.primary} /></View>
        <Text accessibilityRole="header" style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>
        <View style={styles.dots} accessibilityLabel={`Étape ${index + 1} sur ${SLIDES.length}`}>
          {SLIDES.map((s, i) => <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />)}
        </View>
      </View>
      <View style={styles.footer}>
        <Button label={last ? 'Commencer' : 'Suivant'} onPress={() => (last ? finishOnboarding() : setIndex(index + 1))} />
        {!last && <Button label="Passer" variant="link" onPress={finishOnboarding} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 14 },
  icon: { width: 128, height: 128, borderRadius: 64, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 24, color: colors.textMuted, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 8, marginTop: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong },
  dotActive: { width: 24, backgroundColor: colors.primary },
  footer: { minHeight: 116, gap: 8, paddingBottom: 8 },
});
