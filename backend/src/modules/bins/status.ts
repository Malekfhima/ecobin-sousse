import { env } from '../../config/env.js';

export type BinStatus = 'OK' | 'WARNING' | 'CRITICAL' | 'FIRE';

export const WARNING_THRESHOLD = 50;

export function binStatus(fillPct: number, fire = false): BinStatus {
  if (fire) return 'FIRE';
  if (fillPct >= env.FULL_THRESHOLD) return 'CRITICAL';
  if (fillPct >= WARNING_THRESHOLD) return 'WARNING';
  return 'OK';
}

/** Taux de remplissage a partir de la distance mesuree par le capteur ultrason. */
export function fillFromDistance(distanceCm: number, heightCm: number, deadZoneCm: number): number {
  const range = heightCm - deadZoneCm;
  if (range <= 0) return 0;
  const fill = ((heightCm - distanceCm) / range) * 100;
  return Math.round(Math.max(0, Math.min(100, fill)) * 10) / 10;
}
