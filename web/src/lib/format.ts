import type { Bin, LatLng } from '../types';

export const DISTRICTS: Array<{ value: string; label: string }> = [
  { value: 'Centre', label: 'Centre' },
  { value: 'Medina', label: 'Médina' },
  { value: 'Boujaafar', label: 'Boujaafar' },
  { value: 'Khezama', label: 'Khezama' },
  { value: 'Sahloul', label: 'Sahloul' },
];

export const LOW_BATTERY_V = 3.6;

const EMPTY = '—';

export function formatNumber(value: number | null, digits = 1, unit = ''): string {
  if (value === null) return EMPTY;
  const text = value.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return unit ? `${text} ${unit}` : text;
}

export function formatDelta(value: number | null): string {
  return value === null ? 'Aucune mesure' : `${value >= 0 ? '+' : ''}${formatNumber(value)} °C / min`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatDuration(minutes: number): string {
  const m = Math.round(minutes);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
}

/** Delai avant qu'un bac soit plein. */
export function formatHours(hours: number | null): string {
  if (hours === null) return 'Plus de 7 jours';
  if (hours === 0) return 'Déjà plein';
  if (hours < 1) return 'Moins d’1 h';
  return hours < 48 ? `${Math.round(hours)} h` : `${Math.round(hours / 24)} jours`;
}

export function formatElapsed(fromIso: string, toIso: string): string {
  const seconds = Math.max(0, (Date.parse(toIso) - Date.parse(fromIso)) / 1000);
  return seconds < 60 ? `${Math.round(seconds)} s` : formatDuration(seconds / 60);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().slice(0, 2);
  return letters.toUpperCase();
}

/** Recherche insensible a la casse et aux accents. */
export function matches(query: string, ...fields: Array<string | null>): boolean {
  const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const q = normalize(query.trim());
  return !q || fields.some((f) => f && normalize(f).includes(q));
}

const SEVERITY = { FIRE: 0, CRITICAL: 1, WARNING: 2, OK: 3 };
export const byUrgency = (a: Bin, b: Bin) => SEVERITY[a.status] - SEVERITY[b.status] || b.fill - a.fill;

export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 100) * 10} m` : formatNumber(km, 1, 'km');
}
