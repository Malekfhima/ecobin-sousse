import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BinRow } from '../components/BinRow';
import { Field, List, Screen, Title } from '../components/ui';
import { useList } from '../lib/hooks';
import type { Bin } from '../types';

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function BinsListScreen() {
  const list = useList<Bin>('/bins?limit=1000');
  const [query, setQuery] = useState('');
  const items = useMemo(
    () => list.items && list.items.filter((b) => normalize(`${b.id} ${b.address} ${b.district} ${b.waste_type}`).includes(normalize(query.trim()))),
    [list.items, query]
  );
  return (
    <Screen>
      <Title>Tous les bacs</Title>
      <View style={styles.search}>
        <Field label="Rechercher" placeholder="Rue, quartier ou type de déchet" value={query} onChangeText={setQuery} />
      </View>
      <List
        list={{ ...list, items }}
        renderItem={({ item }) => <BinRow bin={item} />}
        keyboardShouldPersistTaps="handled"
        empty={{ icon: 'search-outline', title: 'Aucun bac trouvé', text: query ? 'Modifiez votre recherche.' : 'La municipalité n’a pas encore enregistré de bac.' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ search: { marginBottom: 12 } });
