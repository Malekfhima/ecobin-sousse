import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export async function osrmTable(coords: [number, number][]): Promise<number[][] | null> {
  if (!env.OSRM_URL) return null;
  try {
    const locs = coords.map((c) => `${c[1]},${c[0]}`).join(';');
    const url = `${env.OSRM_URL}/table/v1/driving/${locs}?annotations=duration,distance`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json: any = await res.json();
    return json.durations ?? null;
  } catch (e) {
    logger.warn(e, 'OSRM table failed');
    return null;
  }
}

export async function osrmRoute(coords: [number, number][]): Promise<{ distance: number; duration: number; geometry: string } | null> {
  if (!env.OSRM_URL) return null;
  try {
    const locs = coords.map((c) => `${c[1]},${c[0]}`).join(';');
    const url = `${env.OSRM_URL}/route/v1/driving/${locs}?overview=full&geometries=polyline`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json: any = await res.json();
    const r = json.routes?.[0];
    if (!r) return null;
    return { distance: r.distance, duration: r.duration, geometry: r.geometry };
  } catch (e) {
    logger.warn(e, 'OSRM route failed');
    return null;
  }
}