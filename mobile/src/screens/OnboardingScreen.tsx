import { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, FlatList } from 'react-native';

const SLIDES = [
  { title: 'Trouvez un bac libre autour de vous', body: 'Localisez les bacs disponibles près de chez vous en temps réel.' },
  { title: 'Signalez un problème en 3 étapes', body: 'Bac débordant, endommagé ou odeur : signalez-le facilement.' },
  { title: 'Recevez vos jours de passage', body: 'Consultez le calendrier de collecte de votre quartier.' },
];

export default function OnboardingScreen({ navigation }: any) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{slide.title}</Text>
      <Text style={styles.body}>{slide.body}</Text>
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
      <TouchableOpacity
        style={styles.button}
        onPress={() => {
          if (index < SLIDES.length - 1) setIndex(index + 1);
          else navigation.replace('Login');
        }}
      >
        <Text style={styles.buttonText}>{index < SLIDES.length - 1 ? 'Suivant' : 'Commencer'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#F8FAFC' },
  title: { fontSize: 24, fontWeight: '700', color: '#0F172A', marginBottom: 12, textAlign: 'center' },
  body: { fontSize: 16, color: '#475569', textAlign: 'center', marginBottom: 32 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 32, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#CBD5E1' },
  dotActive: { backgroundColor: '#16A34A', width: 20 },
  button: { backgroundColor: '#16A34A', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});