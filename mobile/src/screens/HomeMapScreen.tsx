import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import Map3DWebView from '../components/Map3DWebView';
import { api } from '../lib/api';

const colorFor = (s: string) =>
  s === 'OK' ? '#16A34A' : s === 'WARNING' ? '#EAB308' : '#DC2626';
const labelFor = (s: string) =>
  s === 'OK' ? 'Normal' : s === 'WARNING' ? 'Attention' : s === 'CRITICAL' ? 'Plein' : 'Incendie';

export default function HomeMapScreen() {
  const [bins, setBins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get('/api/v1/bins');
        if (!cancelled) setBins(res?.data || []);
      } catch (e) {
        // fallback empty
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const nearby = bins.slice(0, 6);

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        <Map3DWebView />
      </View>
      <Text style={styles.section}>Bacs à proximité</Text>
      {loading ? (
        <ActivityIndicator color="#16A34A" />
      ) : (
        <FlatList
          data={nearby}
          keyExtractor={(b) => b.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card}>
              <View style={[styles.dot, { backgroundColor: colorFor(item.status) }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.binId}>{item.id}</Text>
                <Text style={styles.binMeta}>{item.district} • {Number(item.fill_pct).toFixed(0)}%</Text>
              </View>
              <Text style={[styles.status, { color: colorFor(item.status) }]}>{labelFor(item.status)}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  mapContainer: { height: 260, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  section: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 8, gap: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  binId: { fontWeight: '600', color: '#0F172A' },
  binMeta: { fontSize: 12, color: '#475569' },
  status: { fontWeight: '600', fontSize: 13 },
});