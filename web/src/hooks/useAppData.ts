import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL, errorMessage, getToken } from '@/lib/api';
import { toBin } from '@/lib/mappers';
import type { User } from '@/types';
import { createActions } from '@/lib/actions';
import { EMPTY, EVENTS, FETCHERS, RESOURCES, type AppData, type Resource } from '@/lib/resources';

const DEBOUNCE_MS = 300;

/**
 * Donnees partagees de l'application. L'API est la seule source de verite : chaque
 * action appelle le serveur puis recharge ce qui a change, et rejette en cas d'echec.
 */
export function useAppData(user: User) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const role = user.role === 'admin' ? 'admin' : 'driver';

  const refresh = useCallback(
    async (...wanted: Resource[]) => {
      const keys = wanted.filter((k) => RESOURCES[role].includes(k));
      // allSettled : une ressource en erreur ne doit pas vider toutes les autres.
      const results = await Promise.allSettled(keys.map((k) => FETCHERS[k]()));
      const patch: Partial<AppData> = {};
      let failure: unknown = null;
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') Object.assign(patch, { [keys[i]]: r.value });
        else failure = r.reason;
      });
      setData((prev) => ({ ...prev, ...patch }));
      setError(failure ? errorMessage(failure) : null);
    },
    [role]
  );

  useEffect(() => {
    const refreshAll = () => refresh(...RESOURCES[role]).finally(() => setLoading(false));
    refreshAll();

    const socket = io(API_URL, { auth: { token: getToken() } });
    let connectedBefore = false;
    socket.on('connect', () => {
      setOnline(true);
      if (connectedBefore) refreshAll(); // rattrape ce qui a change pendant la coupure
      connectedBefore = true;
    });
    socket.on('disconnect', () => setOnline(false));

    // Une mesure ne concerne qu'un bac : on le met a jour sans tout recharger.
    socket.on('bin:update', (raw) => {
      const bin = toBin(raw);
      setData((prev) => ({ ...prev, bins: prev.bins.map((b) => (b.id === bin.id ? bin : b)) }));
    });

    // Les autres evenements arrivent parfois en rafale : on les regroupe.
    const pending = new Set<Resource>();
    let timer: number | undefined;
    for (const [event, resources] of Object.entries(EVENTS)) {
      socket.on(event, () => {
        resources.forEach((r) => pending.add(r));
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          refresh(...pending);
          pending.clear();
        }, DEBOUNCE_MS);
      });
    }
    return () => {
      window.clearTimeout(timer);
      socket.disconnect();
    };
  }, [role, refresh]);

  const actions = useMemo(() => createActions(refresh, role), [refresh, role]);

  return { ...data, loading, error, online, actions };
}
