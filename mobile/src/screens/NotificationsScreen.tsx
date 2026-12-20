import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, Switch, ActivityIndicator } from 'react-native';
import { api } from '../lib/api';

export default function NotificationsScreen() {
  const [alerts, setAlerts] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get('/api/v1/notifications');
        if (!cancelled) setItems(res?.data || []);
      } catch {}
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notifications</Text>
      <View style={styles.pref}>
        <Text style={styles.prefText}>Alertes de remplissage</Text>
        <Switch value={alerts} onValueChange={setAlerts} trackColor={{ true: '#16A34A' }} />
      </View>
      <Text style={styles.section}>Récents</Text>
      {loading ? (
        <ActivityIndicator color="#16A34A" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => String(n.id)}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.title}</Text>
              <Text style={styles.meta}>{item.body}</Text>
              <Text style={styles.time}>
                {item.created_at ? new Date(item.created_at).toLocaleString('fr-FR') : ''}
              </Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.meta}>Aucune notification</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  pref: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  prefText: { color: '#0F172A', fontWeight: '600' },
  section: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 8 },
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  name: { fontWeight: '600', color: '#0F172A' },
  meta: { fontSize: 13, color: '#475569', marginTop: 2 },
  time: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
});