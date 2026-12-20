import { binsRepo } from '../bins/repository.js';
import { alertsRepo } from '../alerts/repository.js';
import { routesRepo } from './repository.js';
import { haversineKm } from '../../routing/haversine.js';
import { osrmTable, osrmRoute } from '../../routing/osrm.js';
import { env } from '../../config/env.js';
import { realtime } from '../../realtime/index.js';
import { alertsService } from '../alerts/service.js';

export const routesService = {
  async optimize(driverId: any, truckId: any) {
    // eligible bins
    const bins = await binsRepo.list({});
    const openAlerts = await alertsRepo.list({ status: 'NEW' });
    const fireBins = new Set(openAlerts.filter((a: any) => a.type === 'FIRE').map((a: any) => a.bin_id));
    const eligible = bins.filter((b: any) => fireBins.has(b.id) || Number(b.fill_pct) >= env.FULL_THRESHOLD);
    // priority: fire first
    eligible.sort((a: any, b: any) => {
      const af = fireBins.has(a.id) ? 0 : 1;
      const bf = fireBins.has(b.id) ? 0 : 1;
      if (af !== bf) return af - bf;
      return Number(b.fill_pct) - Number(a.fill_pct);
    });

    const depot = { lat: env.DEPOT_LAT, lng: env.DEPOT_LNG };
    const points = [depot, ...eligible.map((b: any) => ({ lat: Number(b.lat), lng: Number(b.lng) })), depot];
    // coords for OSRM [lat,lng]
    const coords: [number, number][] = points.map((p) => [p.lat, p.lng]);

    let durations: number[][] | null = await osrmTable(coords);
    let fallback = false;
    if (!durations) {
      fallback = true;
      durations = coords.map((a) => coords.map((b) => (haversineKm(a[0], a[1], b[0], b[1]) / env.AVG_SPEED_KMH) * 3600));
    }

    // nearest neighbor starting after depot, fire bins forced first
    const n = eligible.length;
    // map index in coords: 1..n are bins, 0 depot, n+1 depot end
    const order: number[] = [];
    const visited = new Set<number>();
    // force fire bins first in their relative order (already sorted)
    const fireIndices = eligible.map((b: any, i: number) => (fireBins.has(b.id) ? i : -1)).filter((i) => i >= 0);
    const others = eligible.map((_, i) => i).filter((i) => !fireIndices.includes(i));

    // simple: start with first unvisited (fire first due to sorted eligible)
    let cur = 0; // depot index in coords
    const seq: number[] = [];
    const remaining = [...Array(n).keys()];
    // force fire first
    for (const fi of fireIndices) {
      if (!visited.has(fi)) { seq.push(fi); visited.add(fi); }
    }
    // nearest neighbor for rest
    let lastCoordIdx = 0; // depot
    // after fires, move to last fire location? We'll just chain
    // Build full sequence: fires then nearest neighbor among rest starting from last fire (or depot)
    // Determine starting point for NN: if fires exist, start from last fire; else depot
    let startIdx = 0;
    if (fireIndices.length) startIdx = fireIndices[fireIndices.length - 1] + 1; // coord index
    // remaining others
    const rest = others.slice();
    // nearest neighbor
    let curBin = fireIndices.length ? fireIndices[fireIndices.length - 1] : -1; // bin array index
    while (rest.length) {
      let best = -1; let bestDist = Infinity;
      for (const r of rest) {
        const di = durations![curBin === -1 ? 0 : curBin + 1][r + 1];
        if (di < bestDist) { bestDist = di; best = r; }
      }
      if (best === -1) break;
      seq.push(best);
      rest.splice(rest.indexOf(best), 1);
      curBin = best;
    }
    // final seq is bin array indices in visit order (fires first already? we pushed fires separately then others)
    // Actually we built seq with fires first then appended others via seq.push in loop? We pushed to seq in fire loop, then need push rest results. Let's reconstruct:
    const finalSeq: number[] = [...fireIndices];
    // recompute rest order with NN starting from last fire or depot
    const rest2 = others.slice();
    let cur2 = fireIndices.length ? fireIndices[fireIndices.length - 1] : -1;
    while (rest2.length) {
      let best = -1; let bestDist = Infinity;
      for (const r of rest2) {
        const from = cur2 === -1 ? 0 : cur2 + 1;
        const di = durations![from][r + 1];
        if (di < bestDist) { bestDist = di; best = r; }
      }
      if (best === -1) break;
      finalSeq.push(best);
      rest2.splice(rest2.indexOf(best), 1);
      cur2 = best;
    }

    // 2-opt improvement (skip for fire-first prefix? apply to whole)
    let route = finalSeq.slice();
    const twoOpt = () => {
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 0; i < route.length - 1; i++) {
          for (let j = i + 1; j < route.length; j++) {
            const a = i === 0 ? 0 : route[i - 1] + 1;
            const b = route[i] + 1;
            const c = route[j] + 1;
            const d = j === route.length - 1 ? n + 1 : route[j + 1] + 1;
            const curCost = durations![a][b] + durations![c][d];
            const newCost = durations![a][c] + durations![b][d];
            if (newCost < curCost - 1e-9) {
              route = [...route.slice(0, i), ...route.slice(i, j + 1).reverse(), ...route.slice(j + 1)];
              improved = true;
            }
          }
        }
      }
    };
    // apply 2-opt only to non-fire suffix, keep fire bins at front
    const fireCount = fireIndices.length;
    const prefix = route.slice(0, fireCount);
    const suffix = route.slice(fireCount);
    // optimize suffix indices (mapped to route positions)
    let bestSuffix = suffix.slice();
    // run 2-opt on suffix using durations (indices +1 offset)
    const optSuffix = (arr: number[]) => {
      let r = arr.slice();
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 0; i < r.length - 1; i++) {
          for (let j = i + 1; j < r.length; j++) {
            const a = (i === 0 ? (fireCount > 0 ? fireIndices[fireCount-1] + 1 : 0) : r[i-1] + 1);
            const b = r[i] + 1;
            const c = r[j] + 1;
            const d = (j === r.length - 1 ? n + 1 : r[j+1] + 1);
            const curCost = durations![a][b] + durations![c][d];
            const newCost = durations![a][c] + durations![b][d];
            if (newCost < curCost - 1e-9) {
              r = [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)];
              improved = true;
            }
          }
        }
      }
      return r;
    };
    route = [...prefix, ...optSuffix(suffix)];

    // build stops
    const stops = route.map((idx, i) => ({ bin_id: eligible[idx]!.id, order: i + 1, priority: fireBins.has(eligible[idx]!.id) ? 'P1' : 'P2' }));

    // coords in visit order for OSRM route polyline
    const visitCoords: [number, number][] = [depot, ...route.map((idx) => ({ lat: Number(eligible[idx]!.lat), lng: Number(eligible[idx]!.lng) })), depot].map((p: any) => [p.lat ?? p[0], p.lng ?? p[1]]);
    // fix: visitCoords already [lat,lng]
    const vc: [number, number][] = [ [depot.lat, depot.lng], ...route.map((idx) => [Number(eligible[idx]!.lat), Number(eligible[idx]!.lng)] as [number, number]), [depot.lat, depot.lng] ];

    let distanceM = 0; let durationS = 0; let geometry = '';
    const osrm = await osrmRoute(vc);
    if (osrm) {
      distanceM = osrm.distance; durationS = osrm.duration; geometry = osrm.geometry;
    } else {
      // haversine fallback
      for (let i = 0; i < vc.length - 1; i++) {
        distanceM += haversineKm(vc[i][0], vc[i][1], vc[i+1][0], vc[i+1][1]) * 1000;
      }
      durationS = (distanceM / 1000 / env.AVG_SPEED_KMH) * 3600;
    }

    const distanceKm = distanceM / 1000;
    const durationMin = durationS / 60;
    const fuelL = (distanceKm / 100) * env.FUEL_CONSUMPTION_L_PER_100KM;

    // fixed route comparison: all bins in input order (eligible as listed) distance
    const fixedCoords: [number, number][] = [ [depot.lat, depot.lng], ...eligible.map((b: any) => [Number(b.lat), Number(b.lng)] as [number, number]), [depot.lat, depot.lng] ];
    let fixedKm = 0;
    for (let i = 0; i < fixedCoords.length - 1; i++) fixedKm += haversineKm(fixedCoords[i][0], fixedCoords[i][1], fixedCoords[i+1][0], fixedCoords[i+1][1]);
    const kmSaved = Math.max(0, fixedKm - distanceKm);
    // avoided bins: bins not eligible (not full/fire) count
    const avoided = bins.length - eligible.length;

    const createdRoute = await routesRepo.create({
      driver_id: driverId,
      truck_id: truckId,
      distance_km: Number(distanceKm.toFixed(2)),
      duration_min: Number(durationMin.toFixed(2)),
      fuel_l: Number(fuelL.toFixed(2)),
      bins_avoided: avoided,
      km_saved: Number(kmSaved.toFixed(2)),
      polyline: geometry,
      stops: stops.map((s) => ({ bin_id: s.bin_id, order: s.order })),
    });

    realtime.emitRouteUpdate(createdRoute);
    return { ...createdRoute, stops };
  },
  async get(id: string) { return routesRepo.getById(id); },
  async list() { return routesRepo.list(); },
  async today(driverId: any) { return routesRepo.today(driverId); },
  async start(id: string) { const r = await routesRepo.updateStatus(id, 'IN_PROGRESS'); realtime.emitRouteUpdate(r); return r; },
  async finish(id: string) { const r = await routesRepo.updateStatus(id, 'FINISHED'); realtime.emitRouteUpdate(r); return r; },
  async collect(routeId: string, binId: string) {
    await routesRepo.collectStop(routeId, binId);
    await alertsService.resolveFull(binId);
    realtime.emitRouteUpdate(await routesRepo.getById(routeId));
  },
};