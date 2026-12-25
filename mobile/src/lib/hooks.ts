import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { api, errorMessage } from './api';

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

export interface Position {
  lat: number;
  lng: number;
}

export async function getPosition(): Promise<Position> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new Error('Localisation refusée. Autorisez-la dans les réglages du téléphone.');
  try {
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: coords.latitude, lng: coords.longitude };
  } catch {
    throw new Error('Position introuvable. Vérifiez que la localisation est activée.');
  }
}

/** Position du telephone, null si elle est refusee ou pas encore connue. */
export function usePosition(): Position | null {
  const [position, setPosition] = useState<Position | null>(null);
  useEffect(() => {
    let mounted = true;
    getPosition().then((p) => mounted && setPosition(p), () => {});
    return () => {
      mounted = false;
    };
  }, []);
  return position;
}
