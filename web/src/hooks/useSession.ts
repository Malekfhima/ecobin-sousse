import { useCallback, useEffect, useState } from 'react';
import { api, clearToken, getToken, saveToken, setSessionExpiredHandler } from '../lib/api';
import type { User } from '../types';

/** Session de l'utilisateur : restauree au chargement grace au jeton enregistre. */
export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(() => getToken() !== null);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(logout);
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {}) // jeton refuse : deja efface ; serveur injoignable : on garde le jeton
      .finally(() => setRestoring(false));
  }, [logout]);

  const login = useCallback((session: { token: string; user: User }, remember: boolean) => {
    saveToken(session.token, remember);
    setUser(session.user);
  }, []);

  return { user, restoring, login, logout };
}
