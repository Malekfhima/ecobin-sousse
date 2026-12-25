import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getPosition, hasLocationPermission, type Position } from '@/lib/location';
import { canOpenSettings, openSettings, PermissionError } from '@/lib/permissions';

/** Position du telephone, null si elle est refusee ou pas encore connue. */
export function usePosition() {
  const [position, setPosition] = useState<Position | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const mounted = useRef(true);

  const locate = useCallback(async () => {
    try {
      const p = await getPosition();
      if (!mounted.current) return;
      setPosition(p);
      setError(null);
    } catch (e) {
      if (mounted.current) setError(e as Error);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void locate();
    return () => {
      mounted.current = false;
    };
  }, [locate]);

  // Retour des reglages du telephone : l'autorisation a peut-etre ete donnee.
  useEffect(() => {
    if (!error) return;
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state === 'active' && (await hasLocationPermission())) void locate();
    });
    return () => subscription.remove();
  }, [error, locate]);

  const blocked = error instanceof PermissionError && error.blocked && canOpenSettings;
  return { position, error, blocked, enable: blocked ? openSettings : locate };
}
