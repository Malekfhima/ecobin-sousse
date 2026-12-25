import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * En developpement sur le meme Wi-Fi, l'API tourne sur la machine qui sert Expo.
 * Avec un tunnel ou une version publiee, c'est EXPO_PUBLIC_API_URL qui compte.
 */
function resolveApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1';
  if (Platform.OS === 'web') return envUrl || 'http://localhost:4000';

  const host = (Constants.expoConfig?.hostUri ?? '').split(':')[0];
  const isTunnel = /exp\.direct|ngrok|tunnel/.test(host);
  if (host && !isLocal(host) && !isTunnel) return `http://${host}:4000`;
  if (envUrl && !/\/\/(localhost|127\.0\.0\.1)/.test(envUrl)) return envUrl;
  // Depuis l'emulateur Android, « localhost » designe l'emulateur lui-meme.
  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : envUrl || 'http://localhost:4000';
}

export const apiUrl = resolveApiUrl();
const TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 60_000;

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export function setToken(value: string | null) {
  token = value;
}

/** Appele quand le serveur refuse le jeton (expire, compte supprime...). */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue.');

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {};
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const sentToken = token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isForm ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);
  try {
    const res = await fetch(`${apiUrl}/api/v1${path}`, {
      method,
      headers,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    }).catch(() => {
      throw new Error('Serveur injoignable. Vérifiez votre connexion.');
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401 && sentToken && sentToken === token) onUnauthorized();
      throw new Error(json?.error?.message ?? `Erreur du serveur (${res.status}).`);
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
};
