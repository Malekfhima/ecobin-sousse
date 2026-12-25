import crypto from 'node:crypto';
import { getDb } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';
import type { RoutePlan } from './planner.js';

export type RouteStatus = 'PLANNED' | 'IN_PROGRESS' | 'FINISHED' | 'CANCELLED';

const routes = () => getDb().collection('routes');

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc.id as string,
    driver_id: doc.driver_id != null ? String(doc.driver_id) : null,
    driver_name: (doc.driver_name ?? null) as string | null,
    truck_id: doc.truck_id != null ? String(doc.truck_id) : null,
    date: toIso(doc.date),
    started_at: toIso(doc.started_at),
    finished_at: toIso(doc.finished_at),
    status: doc.status as RouteStatus,
    distance_km: doc.distance_km as number,
    duration_min: doc.duration_min as number,
    fuel_l: doc.fuel_l as number,
    fuel_saved_l: (doc.fuel_saved_l ?? 0) as number,
    bins_avoided: doc.bins_avoided as number,
    km_saved: doc.km_saved as number,
    polyline: doc.polyline as string,
    path: (doc.path ?? []) as [number, number][],
    stops: (doc.stops ?? []).map((s: any) => ({
      bin_id: s.bin_id as string,
      order: s.order as number,
      priority: (s.priority ?? 'P2') as string,
      collected: !!s.collected,
      collected_at: toIso(s.collected_at),
    })),
  };
}

export const routesRepo = {
  toApi,
  async create(plan: RoutePlan, assignment: { driver_id: string; driver_name: string; truck_id: string }) {
    const doc = {
      id: 'RT-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      ...assignment,
      ...plan,
      date: new Date(),
      status: 'PLANNED',
      stops: plan.stops.map((s) => ({ ...s, collected: false, collected_at: null })),
    };
    await routes().insertOne(doc);
    return toApi(doc)!;
  },
  async getById(id: string) {
    return toApi(await routes().findOne({ id }));
  },
  async list(driverId?: string) {
    const docs = await routes().find(driverId ? { driver_id: driverId } : {}).sort({ date: -1 }).limit(100).toArray();
    return docs.map((d) => toApi(d)!);
  },
  /** Tournee en cours, sinon la derniere planifiee. */
  async findActiveByDriver(driverId: string, status?: RouteStatus) {
    const docs = await routes()
      .find({ driver_id: driverId, status: status ?? { $in: ['PLANNED', 'IN_PROGRESS'] } })
      .sort({ status: 1, date: -1 }) // 'IN_PROGRESS' < 'PLANNED'
      .limit(1)
      .toArray();
    return toApi(docs[0]);
  },
  /** Derniere tournee terminee depuis minuit, pour afficher le bilan. */
  async findFinishedToday(driverId: string) {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const doc = await routes().findOne(
      { driver_id: driverId, status: 'FINISHED', finished_at: { $gte: midnight } },
      { sort: { finished_at: -1 } }
    );
    return toApi(doc);
  },
  async cancelPlanned(driverId: string) {
    await routes().updateMany({ driver_id: driverId, status: 'PLANNED' }, { $set: { status: 'CANCELLED' } });
  },
  async updateStatus(id: string, status: RouteStatus) {
    const set: Record<string, unknown> = { status };
    if (status === 'IN_PROGRESS') set.started_at = new Date();
    if (status === 'FINISHED') set.finished_at = new Date();
    return toApi(await routes().findOneAndUpdate({ id }, { $set: set }, { returnDocument: 'after' }));
  },
  async collectStop(routeId: string, binId: string) {
    const doc = await routes().findOneAndUpdate(
      { id: routeId, stops: { $elemMatch: { bin_id: binId, collected: false } } },
      { $set: { 'stops.$.collected': true, 'stops.$.collected_at': new Date() } },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
};
