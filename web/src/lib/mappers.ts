/** Conversion des reponses de l'API (snake_case) vers les types de l'interface. */
import type {
  AiStatus, AlertItem, Anomaly, Bin, BinInput, CitizenReport, CollectionRoute, Driver, DriverInput, Kpis, Prediction, RoutePlan, Truck, TruckInput, TruckIssue,
} from '../types';
import { API_URL } from './api';

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export const toBin = (b: any): Bin => ({
  id: b.id,
  district: b.district,
  address: b.address,
  wasteType: b.waste_type,
  capacityL: b.capacity_l,
  heightCm: b.height_cm ?? 100,
  deadZoneCm: b.dead_zone_cm ?? 5,
  fill: Math.round(Number(b.fill_pct ?? 0)),
  temp: num(b.temp_c),
  tempDelta: num(b.temp_delta_per_min),
  battery: num(b.battery_v),
  lastSeen: b.last_seen,
  lat: Number(b.lat),
  lng: Number(b.lng),
  status: b.status,
});

export const fromBin = (b: BinInput) => ({
  id: b.id,
  address: b.address,
  district: b.district,
  capacity_l: b.capacityL,
  waste_type: b.wasteType,
  height_cm: b.heightCm,
  dead_zone_cm: b.deadZoneCm,
  lat: b.lat,
  lng: b.lng,
});

export const toAlert = (a: any): AlertItem => ({
  id: a.id,
  binId: a.bin_id,
  type: a.type,
  state: a.status,
  address: a.address,
  createdAt: a.created_at,
  acknowledgedAt: a.acknowledged_at,
  resolvedAt: a.resolved_at,
  driverName: a.assigned_driver_name,
});

export const toDriver = (d: any): Driver => ({
  id: d.id,
  userId: d.user_id,
  name: d.name,
  license: d.license,
  phone: d.phone,
  email: d.email,
  truckCode: d.truck_id,
  status: d.status,
});

export const fromDriver = (d: DriverInput) => ({
  name: d.name,
  phone: d.phone,
  email: d.email,
  license: d.license,
  truck_id: d.truckCode || null,
  status: d.status,
  ...(d.password && { password: d.password }),
});

export const toTruck = (t: any): Truck => ({
  id: t.id,
  code: t.code,
  plate: t.plate ?? '',
  capacityM3: Number(t.capacity_m3 ?? 0),
  fuelPct: Number(t.fuel_pct ?? 0),
  status: t.status,
  driverName: t.driver_name,
});

export const fromTruck = (t: TruckInput) => ({
  code: t.code,
  plate: t.plate,
  capacity_m3: t.capacityM3,
  fuel_pct: t.fuelPct,
  status: t.status,
});

export const toReport = (r: any): CitizenReport => ({
  id: r.id,
  trackingNumber: r.tracking_number,
  binId: r.bin_id,
  type: r.type,
  message: r.description,
  position: r.gps_lat === null ? null : [r.gps_lat, r.gps_lng],
  author: r.author_name,
  createdAt: r.created_at,
  state: r.status,
  imageUrl: r.photo_url && `${API_URL}${r.photo_url}`,
});

export const toPlan = (r: any): RoutePlan => ({
  distanceKm: r.distance_km,
  durationMin: Math.round(r.duration_min),
  fuelSavedL: r.fuel_saved_l,
  binsAvoided: r.bins_avoided,
  path: r.path,
  stops: r.stops.map((s: any) => ({ binId: s.bin_id, priority: s.priority, collected: !!s.collected, collectedAt: s.collected_at ?? null })),
});

export const toRoute = (r: any): CollectionRoute => ({
  ...toPlan(r),
  id: r.id,
  driverName: r.driver_name ?? '—',
  truckCode: r.truck_id ?? '—',
  date: r.date,
  status: r.status,
});

export const toPrediction = (p: any): Prediction => ({
  binId: p.bin_id,
  method: p.method,
  reason: p.reason,
  fill6h: p.fill_6h,
  fill12h: p.fill_12h,
  fill24h: p.fill_24h,
  hoursToFull: p.hours_to_full,
  recommendation: p.recommendation,
  synthetic: p.data_source === 'synthetic',
  generatedAt: p.generated_at,
});

export const toAnomaly = (a: any): Anomaly => ({
  id: a.id,
  binId: a.bin_id,
  type: a.type,
  severity: a.severity,
  message: a.message,
  method: a.method,
  detectedAt: a.detected_at,
});

export const toAiStatus = ({ model, synthetic_allowed }: any): AiStatus => ({
  syntheticAllowed: synthetic_allowed,
  model: model && {
    version: model.version,
    trainedAt: model.trained_at,
    synthetic: model.data_source !== 'real',
    bins: model.bins,
    days: model.days,
    forecast: Object.entries<any>(model.forecast).map(([horizon, m]) => ({ horizon, selected: m.selected, models: m.models })),
    anomaly: model.anomaly,
  },
});

export const toTruckIssue = (n: any): TruckIssue => ({
  id: n.id,
  title: n.title,
  message: n.body ?? '',
  createdAt: n.created_at,
  read: n.read,
});

export const toKpis = (k: any): Kpis => ({
  routesFinished: k.routes_finished,
  binsAvoided: k.bins_avoided,
  kmSaved: k.km_saved,
  fuelSavedL: k.fuel_saved_l,
  fireReactionSeconds: k.avg_fire_reaction_seconds,
  fillHistory7d: k.fill_history_7d.map((r: any) => ({ day: r.day, avgFill: r.avg_fill })),
});
