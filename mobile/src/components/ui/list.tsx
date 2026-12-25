import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, type FlatListProps } from 'react-native';
import { colors } from '@/theme';
import { Empty, ErrorBox } from './feedback';

interface ListProps<T> extends Omit<FlatListProps<T>, 'data' | 'refreshing'> {
  list: { items: T[] | null; error: string | null; refreshing: boolean; refresh: () => void };
  empty: React.ComponentProps<typeof Empty>;
}

/** Liste avec chargement, erreur, liste vide et « tirer pour actualiser ». */
export function List<T extends { id: string }>({ list, empty, ...props }: ListProps<T>) {
  if (!list.items && !list.error) return <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />;
  return (
    <>
      <ErrorBox message={list.error} onRetry={list.refresh} />
      <FlatList
        data={list.items ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} />}
        ListEmptyComponent={list.items ? <Empty {...empty} /> : undefined}
        {...props}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 48 },
  list: { gap: 10, paddingBottom: 24 },
});
