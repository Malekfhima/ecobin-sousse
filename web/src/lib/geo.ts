import type { Bin, CollectionRoute, LatLng } from '../types';

export interface Zone {
  name: string;
  /** Contour ferme. */
  outline: LatLng[];
}

export interface TruckPosition {
  code: string;
  driverName: string;
  routeId: string;
  position: LatLng;
  /** Bac du dernier arret, ou null si le camion n'a pas quitte le depot. */
  lastBinId: string | null;
  collected: number;
  total: number;
}

const METERS_PER_DEGREE = 111_320;

/** Polygone regulier autour d'un point ; `radius` en metres. */
export function circle([lat, lng]: LatLng, radius: number, sides = 16): LatLng[] {
  const scale = Math.cos((lat * Math.PI) / 180);
  return Array.from({ length: sides + 1 }, (_, i) => {
    const angle = ((i % sides) / sides) * 2 * Math.PI;
    return [
      lat + (radius * Math.sin(angle)) / METERS_PER_DEGREE,
      lng + (radius * Math.cos(angle)) / (METERS_PER_DEGREE * scale),
    ];
  });
}

/** Enveloppe convexe (chaine monotone d'Andrew), fermee. */
export function convexHull(points: LatLng[]): LatLng[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: LatLng, a: LatLng, b: LatLng) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: LatLng[]) => {
    const hull: LatLng[] = [];
    for (const p of list) {
      while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
      hull.push(p);
    }
    return hull.slice(0, -1);
  };
  const hull = [...half(sorted), ...half(sorted.reverse())];
  return [...hull, hull[0]];
}

/** Zones de collecte : le contour des bacs de chaque quartier, elargi de 120 m. */
export function collectionZones(bins: Bin[]): Zone[] {
  return [...new Set(bins.map((b) => b.district))].sort().map((name) => ({
    name,
    outline: convexHull(bins.filter((b) => b.district === name).flatMap((b) => circle([b.lat, b.lng], 120))),
  }));
}

/** Sans GPS, un camion est place a son dernier arret confirme. */
export function truckPositions(routes: CollectionRoute[], bins: Bin[]): TruckPosition[] {
  return routes
    .filter((r) => r.status === 'IN_PROGRESS')
    .flatMap((r) => {
      const done = r.stops.filter((s) => s.collected);
      const last = [...done].sort((a, b) => (a.collectedAt ?? '').localeCompare(b.collectedAt ?? '')).at(-1);
      const bin = bins.find((b) => b.id === last?.binId);
      const position: LatLng | undefined = bin ? [bin.lat, bin.lng] : r.path[0];
      return position
        ? [{ code: r.truckCode, driverName: r.driverName, routeId: r.id, position, lastBinId: bin?.id ?? null, collected: done.length, total: r.stops.length }]
        : [];
    });
}
