const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

let token: string | null = null;

export const apiUrl = API_URL;

export function getToken(): string | null {
  return token;
}

export function setToken(t: string | null): void {
  token = t;
}

async function request(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    ...(init.headers as any),
  };
  const isForm = init.body instanceof FormData;
  if (!isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  get: (p: string) => request(p),
  post: (p: string, body?: any) => request(p, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: (p: string, body?: any) => request(p, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  del: (p: string) => request(p, { method: 'DELETE' }),
  postForm: (p: string, form: FormData) => request(p, { method: 'POST', body: form }),
};