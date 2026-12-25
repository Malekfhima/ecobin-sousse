import { env } from '../../config/env.js';
import { HttpError } from '../../utils/errors.js';

export type Recommendation = 'NOW' | 'TODAY' | 'TOMORROW' | 'NONE';

export interface Prediction {
  bin_id: string;
  /** null : pas de prediction, voir `reason`. */
  method: 'model' | 'trend' | null;
  reason: 'NO_DATA' | 'SENSOR_OFFLINE' | 'TOO_SHORT' | null;
  as_of: string | null;
  fill_now: number | null;
  fill_6h: number | null;
  fill_12h: number | null;
  fill_24h: number | null;
  hours_to_full: number | null;
  recommendation: Recommendation;
}

export interface DetectedAnomaly {
  bin_id: string;
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  message: string;
  method: 'rule' | 'isolation_forest';
  detected_at: string;
  value: number | null;
}

export interface ModelInfo {
  version: string;
  trained_at: string;
  /** `synthetic` : ses resultats ne valent rien sur le terrain. */
  data_source: 'real' | 'synthetic';
  rows: number;
  bins: number;
  days: number;
  forecast: Record<string, unknown>;
  anomaly: Record<string, unknown> | null;
}

export interface ModelStatus {
  model: ModelInfo | null;
  synthetic_allowed: boolean;
}

const unavailable = () => new HttpError(503, 'AI_UNAVAILABLE', 'Le service d’analyse IA ne répond pas.');

async function call<T>(method: 'GET' | 'POST', path: string, timeoutMs: number, body?: unknown): Promise<T> {
  if (!env.AI_SERVICE_URL) throw new HttpError(503, 'AI_DISABLED', 'Le service d’analyse IA n’est pas configuré.');
  let res: Response;
  try {
    res = await fetch(env.AI_SERVICE_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw unavailable();
  }
  const json = (await res.json().catch(() => null)) as any;
  if (res.ok) return json as T;
  // 4xx : le service explique pourquoi (historique trop court, entrainement deja en cours...).
  if (res.status < 500 && typeof json?.detail === 'string') throw new HttpError(res.status, 'AI_REFUSED', json.detail);
  throw unavailable();
}

export const aiClient = {
  model: () => call<ModelStatus>('GET', '/model', 5_000),
  train: (source: string) => call<ModelInfo>('POST', '/train', 300_000, { source }),
  analyze: () =>
    call<ModelStatus & { generated_at: string; predictions: Prediction[]; anomalies: DetectedAnomaly[] }>('POST', '/analyze', 60_000),
};
