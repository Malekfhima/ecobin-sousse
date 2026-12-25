import { StyleSheet, Text } from 'react-native';
import { Card, List, Screen } from '@/components/ui';
import { useList } from '@/hooks/useList';
import { colors } from '@/theme';
import type { CollectionSlot } from '@/types';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const dayLabel = (day: string | number) => (typeof day === 'number' ? DAYS[day % 7] : day);

export default function CollectionDaysScreen() {
  const list = useList<CollectionSlot>('/schedule');
  return (
    <Screen edges={['bottom']}>
      <List
        list={list}
        style={styles.top}
        renderItem={({ item }) => (
          <Card>
            <Text style={styles.day}>{dayLabel(item.day_of_week)}</Text>
            <Text style={styles.meta}>{item.district} · {item.time_of_day}</Text>
          </Card>
        )}
        empty={{ icon: 'calendar-outline', title: 'Aucun jour publié', text: 'La municipalité n’a pas encore publié le calendrier de collecte.' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: 16 },
  day: { fontSize: 17, fontWeight: '700', color: colors.primary },
  meta: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
});
