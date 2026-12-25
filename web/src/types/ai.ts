export type Recommendation = 'NOW' | 'TODAY' | 'TOMORROW' | 'NONE';

export interface Prediction {
  binId: string;
  /** null : pas de prediction possible, voir `reason`. */
  method: 'model' | 'trend' | null;
  reason: 'NO_DATA' | 'SENSOR_OFFLINE' | 'TOO_SHORT' | null;
  fill6h: number | null;
  fill12h: number | null;
  fill24h: number | null;
  hoursToFull: number | null;
  recommendation: Recommendation;
  synthetic: boolean;
  generatedAt: string;
}

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Anomaly {
  id: string;
  binId: string;
  type: string;
  severity: AnomalySeverity;
  message: string;
  method: 'rule' | 'isolation_forest';
  detectedAt: string;
}

export interface ModelScore {
  mae: number;
  rmse: number;
  r2: number;
}

export interface AiModel {
  version: string;
  trainedAt: string;
  synthetic: boolean;
  bins: number;
  days: number;
  forecast: Array<{ horizon: string; selected: string; models: Record<string, ModelScore> }>;
  anomaly: { precision: number; recall: number } | null;
}

export interface AiStatus {
  model: AiModel | null;
  syntheticAllowed: boolean;
}
