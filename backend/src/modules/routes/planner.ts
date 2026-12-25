import { env } from '../../config/env.js';
import { haversineKm } from '../../routing/haversine.js';
import { optimizeOrder } from '../../routing/optimizer.js';
import { decodePolyline, osrmRoute, osrmTable, type LatLng } from '../../routing/osrm.js';
import { badRequest } from '../../utils/errors.js';
import { alertsRepo } from '../alerts/repository.js';
import { binsRepo } from '../bins/repository.js';

const DEPOT: LatLng = [env.DEPOT_LAT, env.DEPOT_LNG];
const round = (n: number, digits = 2) => Number(n.toFixed(digits));
const km = (a: LatLng, b: LatLng) => haversineKm(a[0], a[1], b[0], b[1]);
const pathKm = (path: LatLng[]) => path.slice(1).reduce((sum, p, i) => sum + km(path[i], p), 0);
const secondsFor = (distanceKm: number) => (distanceKm / env.AVG_SPEED_KMH) * 3600;

/** Calcule l'itineraire optimal, sans rien enregistrer. */
export async function planRoute(binIds?: string[]) {
  const [bins, fires] = await Promise.all([binsRepo.listAll(), alertsRepo.openFireBinIds()]);
  const isFire = (b: (typeof bins)[number]) => fires.has(b.id) || b.status === 'FIRE';

  const wanted = binIds && new Set(binIds);
  const selected = bins
    .filter((b) => (wanted ? wanted.has(b.id) : isFire(b) || Number(b.fill_pct) >= env.FULL_THRESHOLD))
    .sort((a, b) => Number(isFire(b)) - Number(isFire(a)) || Number(b.fill_pct) - Number(a.fill_pct));
  if (selected.length === 0) throw badRequest('Aucun bac à collecter pour le moment.', 'NO_ELIGIBLE_BINS');

  const position = (b: (typeof bins)[number]): LatLng => [Number(b.lat), Number(b.lng)];
  const nodes = [DEPOT, ...selected.map(position), DEPOT];
  const cost = (await osrmTable(nodes)) ?? nodes.map((a) => nodes.map((b) => secondsFor(km(a, b))));
  const ordered = optimizeOrder(cost, selected.length, selected.filter(isFire).length).map((i) => selected[i]);

  const waypoints = [DEPOT, ...ordered.map(position), DEPOT];
  const osrm = await osrmRoute(waypoints);
  const straightKm = pathKm(waypoints);
  const distanceKm = osrm ? osrm.distance / 1000 : straightKm;

  // Reference : tournee fixe passant par tous les bacs du parc. Les deux distances sont
  // prises a vol d'oiseau, puis ramenees a l'echelle de la distance reelle.
  const fixedKm = pathKm([DEPOT, ...bins.map(position), DEPOT]);
  const scale = straightKm > 0 ? distanceKm / straightKm : 1;
  const kmSaved = Math.max(0, fixedKm - straightKm) * scale;
  const litres = (d: number) => (d / 100) * env.FUEL_CONSUMPTION_L_PER_100KM;

  return {
    distance_km: round(distanceKm),
    duration_min: Math.round((osrm ? osrm.duration : secondsFor(distanceKm)) / 60),
    fuel_l: round(litres(distanceKm)),
    fuel_saved_l: round(litres(kmSaved)),
    bins_avoided: bins.length - selected.length,
    km_saved: round(kmSaved),
    polyline: osrm?.geometry ?? '',
    path: osrm ? decodePolyline(osrm.geometry) : waypoints,
    stops: ordered.map((b, i) => ({ bin_id: b.id, order: i + 1, priority: isFire(b) ? 'P1' : 'P2' })),
  };
}

export type RoutePlan = Awaited<ReturnType<typeof planRoute>>;
