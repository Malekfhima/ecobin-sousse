import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '../types';
import { api, setToken, setUnauthorizedHandler } from './api';
import { storage } from './storage';

const TOKEN_KEY = 'ecobin_token';
const USER_KEY = 'ecobin_user';
const ONBOARDED_KEY = 'ecobin_onboarded';

interface Session {
  /** false tant que la session enregistree n'est pas relue. */
  ready: boolean;
  user: User | null;
  onboarded: boolean;
  finishOnboarding: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [onboarded, setOnboarded] = useState(false);

  const save = useCallback((session: { token: string; user: User } | null) => {
    setToken(session?.token ?? null);
    setUser(session?.user ?? null);
    void storage.set(TOKEN_KEY, session?.token ?? null);
    void storage.set(USER_KEY, session ? JSON.stringify(session.user) : null);
  }, []);
  const logout = useCallback(() => save(null), [save]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    void (async () => {
      const [token, savedUser, seen] = await Promise.all([
        storage.get(TOKEN_KEY),
        storage.get(USER_KEY),
        storage.get(ONBOARDED_KEY),
      ]);
      setOnboarded(seen === '1');
      if (token && savedUser) {
        setToken(token);
        setUser(JSON.parse(savedUser));
        // Verifie le jeton en arriere-plan ; hors ligne, la session reste ouverte.
        api.get<{ user: User }>('/auth/me').then((res) => setUser((u) => u && res.user), () => {});
      }
      setReady(true);
    })();
  }, [logout]);

  const value = useMemo<Session>(
    () => ({
      ready,
      user,
      onboarded,
      finishOnboarding: () => {
        setOnboarded(true);
        void storage.set(ONBOARDED_KEY, '1');
      },
      login: async (email, password) => save(await api.post('/auth/login', { email: email.trim(), password })),
      register: async (name, email, password) =>
        save(await api.post('/auth/register', { name: name.trim(), email: email.trim(), password })),
      logout,
    }),
    [ready, user, onboarded, save, logout]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession doit etre utilise dans SessionProvider');
  return session;
}
