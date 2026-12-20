import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator } from 'react-native';
import { api } from '../lib/api';

const colorFor = (s: string) =>
  s === 'OK' ? '#16A34A' : s === 'WARNING' ? '#EAB308' : '#DC2626';
const labelFor = (s: string) =>
  s === 'OK' ? 'Normal' : s === 'WARNING' ? 'Attention' : s === 'CRITICAL' ? 'Plein' : 'Incendie';

export default function BinsListScreen() {
  const [bins, setBins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get('/api/v1/bins');
        if (!cancelled) setBins(res?.data || []);
      } catch {}
      finally { if (!cancelled) setLoading(false); }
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
      <Text style={styles.title}>Bacs à proximité</Text>
      <FlatList
        data={bins}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.address}</Text>
              <Text style={styles.meta}>{item.id} • {Number(item.fill_pct).toFixed(0)}% rempli</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: colorFor(item.status) + '22' }]}>
              <Text style={[styles.badgeText, { color: colorFor(item.status) }]}>{labelFor(item.status)}</Text>
            </View>
          </View>
        )}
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
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});