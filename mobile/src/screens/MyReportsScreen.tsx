import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card, List, Screen, Title } from '../components/ui';
import { useList } from '../lib/hooks';
import { formatDate, REPORT_STATUS, REPORT_TYPES } from '../lib/labels';
import { colors } from '../theme';
import type { Report } from '../types';

export default function MyReportsScreen() {
  const list = useList<Report>('/reports/mine');
  return (
    <Screen>
      <Title>Mes signalements</Title>
      <List
        list={list}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.name}>{REPORT_TYPES[item.type]}{item.bin_id && ` · ${item.bin_id}`}</Text>
              <Badge tone={REPORT_STATUS[item.status]} />
            </View>
            {item.description && <Text style={styles.text}>{item.description}</Text>}
            <Text style={styles.meta}>{item.tracking_number} · {formatDate(item.created_at)}</Text>
          </Card>
        )}
        empty={{ icon: 'document-text-outline', title: 'Aucun signalement', text: 'Un bac plein ou cassé ? Signalez-le depuis l’onglet « Signaler ».' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  text: { fontSize: 14, color: colors.text, lineHeight: 20 },
  meta: { fontSize: 12, color: colors.textMuted },
});
