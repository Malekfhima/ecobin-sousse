import * as Location from 'expo-location';
import { PermissionError } from './permissions';

export interface Position {
  lat: number;
  lng: number;
}

/** Vrai si la position est deja autorisee ; n'affiche aucune demande. */
export const hasLocationPermission = async () => (await Location.getForegroundPermissionsAsync()).granted;

/** Demande l'autorisation si besoin, puis lit la position. */
export async function getPosition(): Promise<Position> {
  const { granted, canAskAgain } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new PermissionError('Localisation refusée. Autorisez-la pour continuer.', !canAskAgain);
  try {
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: coords.latitude, lng: coords.longitude };
  } catch {
    throw new Error('Position introuvable. Vérifiez que la localisation est activée.');
  }
}
