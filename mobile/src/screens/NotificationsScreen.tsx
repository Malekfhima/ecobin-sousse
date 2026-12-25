import { Pressable, StyleSheet, Text } from 'react-native';
import { Card, List, Screen } from '../components/ui';
import { api } from '../lib/api';
import { useList } from '../lib/hooks';
import { formatDate } from '../lib/labels';
import { colors } from '../theme';
import type { AppNotification } from '../types';

export default function NotificationsScreen() {
  const list = useList<AppNotification>('/notifications');
  const markRead = async (id: string) => {
    list.setItems((prev) => prev && prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await api.patch(`/notifications/${id}/read`).catch(list.refresh);
  };
  return (
    <Screen edges={['bottom']}>
      <List
        list={list}
        style={styles.top}
        renderItem={({ item }) => (
          <Pressable
            disabled={item.read}
            onPress={() => markRead(item.id)}
            accessibilityRole={item.read ? undefined : 'button'}
            accessibilityHint={item.read ? undefined : 'Marque la notification comme lue'}
          >
            <Card style={!item.read && styles.unread}>
              <Text style={[styles.title, !item.read && styles.bold]}>{item.title}</Text>
              {item.body && <Text style={styles.body}>{item.body}</Text>}
              <Text style={styles.time}>{formatDate(item.created_at)}{!item.read && ' · non lue'}</Text>
            </Card>
          </Pressable>
        )}
        empty={{ icon: 'notifications-outline', title: 'Aucune notification', text: 'Vous serez prévenu ici quand un signalement avance.' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: 16 },
  unread: { borderColor: colors.primary, backgroundColor: '#F0FDF4' },
  title: { fontSize: 15, fontWeight: '500', color: colors.text },
  bold: { fontWeight: '700' },
  body: { fontSize: 14, color: colors.textMuted, marginTop: 4, lineHeight: 20 },
  time: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
});
