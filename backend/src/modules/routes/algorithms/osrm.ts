import { env } from '../../../config/env.js';
import { logger } from '../../../utils/logger.js';

/** [latitude, longitude] */
export type LatLng = [number, number];

const TIMEOUT_MS = 3000;

async function osrm(service: 'table' | 'route', coords: LatLng[], query: string): Promise<any | null> {
  if (!env.OSRM_URL) return null;
  const path = coords.map(([lat, lng]) => `${lng},${lat}`).join(';');
  try {
    const res = await fetch(`${env.OSRM_URL}/${service}/v1/driving/${path}?${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? await res.json() : null;
  } catch (e: any) {
    logger.warn(`OSRM ${service} indisponible (${e?.message}), calcul a vol d'oiseau`);
    return null;
  }
}

/** Matrice des durees (secondes), ou null si OSRM est indisponible ou incomplet. */
export async function osrmTable(coords: LatLng[]): Promise<number[][] | null> {
  const durations = (await osrm('table', coords, 'annotations=duration'))?.durations;
  const complete = Array.isArray(durations) && durations.every((row) => row.every((v: unknown) => v !== null));
  return complete ? durations : null;
}

export async function osrmRoute(coords: LatLng[]) {
  const route = (await osrm('route', coords, 'overview=full&geometries=polyline'))?.routes?.[0];
  if (!route) return null;
  return {
    distance: route.distance as number,
    duration: route.duration as number,
    geometry: route.geometry as string,
  };
}

/** Decode une polyline Google/OSRM (precision 5). */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  const next = () => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += next();
    lng += next();
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}
