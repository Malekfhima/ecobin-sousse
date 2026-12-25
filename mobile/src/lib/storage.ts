import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Trousseau chiffre du telephone ; sur le web (developpement), localStorage. */
export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      return Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string | null): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } else if (value === null) await SecureStore.deleteItemAsync(key);
      else await SecureStore.setItemAsync(key, value);
    } catch {
      // Stockage indisponible : la session dure jusqu'a la fermeture de l'app.
    }
  },
};
