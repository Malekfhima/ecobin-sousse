import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc.id ?? doc._id?.toString(),
    driver_id: doc.driver_id != null ? String(doc.driver_id) : null,
    truck_id: doc.truck_id != null ? String(doc.truck_id) : null,
    date: doc.date instanceof Date ? doc.date.toISOString() : doc.date,
    status: doc.status,
    distance_km: doc.distance_km,
    duration_min: doc.duration_min,
    fuel_l: doc.fuel_l,
    bins_avoided: doc.bins_avoided,
    km_saved: doc.km_saved,
    polyline: doc.polyline,
    stops: (doc.stops || []).map((s: any) => ({
      bin_id: s.bin_id,
      order: s.order,
      collected: !!s.collected,
      collected_at: s.collected_at instanceof Date ? s.collected_at.toISOString() : s.collected_at,
    })),
  };
}

export const routesRepo = {
  toApi,
  async create(data: any) {
    const id = 'RT-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const doc = {
      id,
      driver_id: data.driver_id != null ? String(data.driver_id) : null,
      truck_id: data.truck_id != null ? String(data.truck_id) : null,
      date: new Date(),
      status: 'PLANNED',
      distance_km: data.distance_km,
      duration_min: data.duration_min,
      fuel_l: data.fuel_l,
      bins_avoided: data.bins_avoided,
      km_saved: data.km_saved,
      polyline: data.polyline,
      stops: (data.stops || []).map((s: any, i: number) => ({
        bin_id: s.bin_id,
        order: s.order ?? i + 1,
        collected: false,
        collected_at: null,
      })),
    };
    await getDb().collection('routes').insertOne(doc);
    return toApi(doc);
  },
  async getById(id: string) {
    const doc = await getDb().collection('routes').findOne({ id });
    return toApi(doc);
  },
  async list() {
    const docs = await getDb().collection('routes').find({}).sort({ date: -1 }).toArray();
    return docs.map(toApi);
  },
  async today(driverId: any) {
    const doc = await getDb().collection('routes').findOne(
      { driver_id: String(driverId), status: { $in: ['PLANNED', 'IN_PROGRESS'] } },
      { sort: { date: -1 } }
    );
    return toApi(doc);
  },
  async updateStatus(id: string, status: string) {
    const set: any = { status };
    if (status === 'IN_PROGRESS') set.started_at = new Date();
    if (status === 'FINISHED' || status === 'FINISHED') set.finished_at = new Date();
    const doc = await getDb().collection('routes').findOneAndUpdate(
      { id },
      { $set: set },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
  async collectStop(routeId: string, binId: string) {
    await getDb().collection('routes').updateOne(
      { id: routeId, 'stops.bin_id': binId },
      { $set: { 'stops.$.collected': true, 'stops.$.collected_at': new Date() } }
    );
    // resolve FULL alert for this bin
    await getDb().collection('alerts').updateMany(
      { bin_id: binId, type: 'FULL', status: { $ne: 'RESOLVED' } },
      { $set: { status: 'RESOLVED', resolved_at: new Date() } }
    );
  },
};