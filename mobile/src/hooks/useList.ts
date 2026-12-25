import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api, errorMessage } from '@/lib/api';

/** Charge une liste de l'API, et la recharge chaque fois que l'ecran redevient visible. */
export function useList<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latest.current;
    try {
      const { data } = await api.get<{ data: T[] }>(path);
      if (id !== latest.current) return;
      setItems(data);
      setError(null);
    } catch (e) {
      if (id === latest.current) setError(errorMessage(e));
    }
  }, [path]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        latest.current++; // ignore une reponse arrivee apres la sortie de l'ecran
      };
    }, [load])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { items, setItems, error, refreshing, refresh };
}
