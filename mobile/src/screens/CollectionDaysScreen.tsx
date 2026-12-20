import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator } from 'react-native';
import { api } from '../lib/api';

export default function CollectionDaysScreen() {
  const [days, setDays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get('/api/v1/schedule');
        if (!cancelled) setDays(res?.data || []);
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
      <Text style={styles.title}>Jours de passage</Text>
      <FlatList
        data={days}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.day}>{item.day_of_week}</Text>
            <Text style={styles.meta}>{item.district}</Text>
            <Text style={styles.time}>{item.time_of_day}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.meta}>Aucun créneau</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  day: { fontSize: 17, fontWeight: '700', color: '#16A34A' },
  meta: { fontSize: 13, color: '#475569', marginTop: 4 },
  time: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
});