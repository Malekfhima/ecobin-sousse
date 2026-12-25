import { Linking, Platform } from 'react-native';

/** Autorisation refusee. `blocked` : le telephone ne la redemandera plus, il faut passer par ses reglages. */
export class PermissionError extends Error {
  constructor(message: string, readonly blocked: boolean) {
    super(message);
  }
}

/** Un navigateur ne permet pas d'ouvrir ses reglages. */
export const canOpenSettings = Platform.OS !== 'web';

export const openSettings = () => void Linking.openSettings();
