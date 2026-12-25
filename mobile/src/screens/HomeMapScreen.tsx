import { StyleSheet, View } from 'react-native';
import { BinRow } from '@/components/BinRow';
import BinsMap from '@/components/BinsMap';
import { Button, List, Screen, Title } from '@/components/ui';
import { useList } from '@/hooks/useList';
import { usePosition } from '@/hooks/usePosition';
import { colors, radius } from '@/theme';
import type { Bin } from '@/types';

export default function HomeMapScreen() {
  const { position, error, blocked, enable } = usePosition();
  const bins = useList<Bin>('/bins?limit=1000');
  // Sans position, on montre les bacs les moins remplis plutot qu'une fausse proximite.
  const near = useList<Bin>(position ? `/bins/nearest?lat=${position.lat}&lng=${position.lng}&limit=5` : '/bins?limit=1000');
  const available = position
    ? near.items
    : near.items && near.items.filter((b) => b.status === 'OK' || b.status === 'WARNING').sort((a, b) => a.fill_pct - b.fill_pct).slice(0, 5);

  return (
    <Screen>
      <Title subtitle={position ? 'Les plus proches de vous.' : 'Activez la localisation pour voir les plus proches.'}>
        Bacs disponibles
      </Title>
      {error && !position && (
        <View style={styles.enable}>
          <Button icon="location-outline" variant="secondary" label={blocked ? 'Ouvrir les réglages' : 'Activer la localisation'} onPress={enable} />
        </View>
      )}
      <View style={styles.map}>
        <BinsMap bins={bins.items ?? []} position={position} />
      </View>
      <List
        list={{ ...near, items: available }}
        renderItem={({ item }) => <BinRow bin={item} />}
        empty={{ icon: 'trash-outline', title: 'Aucun bac disponible', text: 'Réessayez un peu plus tard.' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  enable: { marginBottom: 14 },
  map: { height: 280, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
});
