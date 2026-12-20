import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator } from 'react-native';
import { api } from '../lib/api';

const colorFor = (s: string) => (s === 'Résolu' || s === 'Traité' ? '#16A34A' : '#EAB308');
const mapStatus = (s: string) =>
  s === 'RECEIVED' ? 'En cours' : s === 'IN_PROGRESS' ? 'En cours' : 'Traité';

export default function MyReportsScreen() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get('/api/v1/reports/mine');
        if (!cancelled) setReports(res?.data || []);
      } catch {
        try {
          const res: any = await api.get('/api/v1/reports');
          if (!cancelled) setReports(res?.data || []);
        } catch {}
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#16A34A" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mes signalements</Text>
      <FlatList
        data={reports}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.type} — {item.bin_id}</Text>
              <Text style={styles.meta}>
                {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : ''}
              </Text>
            </View>
            <Text style={[styles.status, { color: colorFor(mapStatus(item.status)) }]}>{mapStatus(item.status)}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.meta}>Aucun signalement</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  name: { fontWeight: '600', color: '#0F172A' },
  meta: { fontSize: 12, color: '#475569', marginTop: 2 },
  status: { fontWeight: '600', fontSize: 13 },
});