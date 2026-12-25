import type { BinStatus } from '../../types';

/** Memes couleurs que les marqueurs 2D (index.css), pour les rendus WebGL. */
export const STATUS_COLORS: Record<BinStatus, string> = {
  OK: '#16a34a',
  WARNING: '#eab308',
  CRITICAL: '#dc2626',
  FIRE: '#dc2626',
};
export const ROUTE_COLOR = '#0ea5e9';
export const ZONE_COLOR = '#6366f1';
export const FORECAST_COLOR = '#0ea5e9';
