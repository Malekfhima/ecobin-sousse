import { env } from '../../config/env.js';
import { getDb } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';
import { binStatus } from './status.js';

function toApi(doc: any) {
  if (!doc) return null;
  const pos = doc.position?.coordinates;
  const lng = pos ? pos[0] : doc.lng;
  const lat = pos ? pos[1] : doc.lat;
  return {
    id: doc.bin_id ?? doc._id?.toString(),
    bin_id: doc.bin_id,
    address: doc.address,
    district: doc.district,
    capacity_l: doc.capacity_l,
    waste_type: doc.waste_type,
    height_cm: doc.height_cm,
    dead_zone_cm: doc.dead_zone_cm,
    fill_pct: doc.fill_pct,
    status: doc.status,
    temp_c: doc.temp_c,
    temp_delta_per_min: doc.temp_delta_per_min,
    battery_v: doc.battery_v,
    last_seen: toIso(doc.last_seen),
    lat,
    lng,
  };
}

export const binsRepo = {
  toApi,
  async list(filters?: { status?: string; district?: string; low_battery?: string; page?: number; limit?: number }) {
    const f = filters || {};
    const query: any = {};
    if (f.status) query.status = f.status;
    if (f.district) query.district = f.district;
    if (f.low_battery === 'true') query.battery_v = { $lt: env.LOW_BATTERY_THRESHOLD };
    const page = f.page ?? 1;
    const limit = f.limit ?? 50;
    const skip = (page - 1) * limit;
    const docs = await getDb().collection('bins').find(query).sort({ bin_id: 1 }).skip(skip).limit(limit).toArray();
    return docs.map(toApi);
  },
  /** Tous les bacs, sans pagination (calculs internes). */
  async listAll() {
    const docs = await getDb().collection('bins').find({}).sort({ bin_id: 1 }).toArray();
    return docs.map((d) => toApi(d)!);
  },
  async getById(id: string) {
    const doc = await getDb().collection('bins').findOne({ bin_id: id });
    return toApi(doc);
  },
  async history(id: string, hours: number) {
    const since = new Date(Date.now() - hours * 3600 * 1000);
    const docs = await getDb().collection('measurements')
      .find({ 'meta.bin_id': id, timestamp: { $gt: since } })
      .sort({ timestamp: 1 }).toArray();
    return docs.map((d: any) => ({
      timestamp: toIso(d.timestamp),
      fill_pct: d.fill_pct,
      distance_cm: d.distance_cm,
      temp_c: d.temp_c,
      temp_delta_per_min: d.temp_delta_per_min,
      battery_v: d.battery_v,
      status: d.status,
    }));
  },
  async nearest(lat: number, lng: number, limit: number) {
    const pipeline = [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distance_m',
          spherical: true,
          query: { status: { $nin: ['CRITICAL', 'FIRE'] } },
        },
      },
      { $limit: limit },
    ];
    const docs = await getDb().collection('bins').aggregate(pipeline).toArray();
    return docs.map((d: any) => ({
      id: d.bin_id,
      address: d.address,
      district: d.district,
      fill_pct: d.fill_pct,
      status: d.status,
      battery_v: d.battery_v,
      lat: d.position.coordinates[1],
      lng: d.position.coordinates[0],
      distance_m: d.distance_m,
    }));
  },
  async create(data: any) {
    const doc = {
      bin_id: data.id,
      address: data.address,
      district: data.district,
      capacity_l: data.capacity_l,
      waste_type: data.waste_type,
      height_cm: data.height_cm,
      dead_zone_cm: data.dead_zone_cm,
      position: { type: 'Point', coordinates: [data.lng, data.lat] },
      fill_pct: 0,
      status: 'OK',
      temp_c: null,
      temp_delta_per_min: null,
      battery_v: null,
      last_seen: null,
    };
    await getDb().collection('bins').insertOne(doc);
    return toApi(doc);
  },
  async update(id: string, data: any) {
    const set: any = {};
    if (data.address !== undefined) set.address = data.address;
    if (data.district !== undefined) set.district = data.district;
    if (data.capacity_l !== undefined) set.capacity_l = data.capacity_l;
    if (data.waste_type !== undefined) set.waste_type = data.waste_type;
    if (data.height_cm !== undefined) set.height_cm = data.height_cm;
    if (data.dead_zone_cm !== undefined) set.dead_zone_cm = data.dead_zone_cm;
    if (data.lat !== undefined && data.lng !== undefined) {
      set.position = { type: 'Point', coordinates: [data.lng, data.lat] };
    }
    if (Object.keys(set).length) {
      await getDb().collection('bins').updateOne({ bin_id: id }, { $set: set });
    }
    return this.getById(id);
  },
  async remove(id: string) {
    await getDb().collection('bins').deleteOne({ bin_id: id });
  },
  /** Le bac vient d'etre vide par un chauffeur. */
  async markEmptied(id: string) {
    await getDb().collection('bins').updateOne({ bin_id: id }, { $set: { fill_pct: 0, status: 'OK', emptied_at: new Date() } });
    return this.getById(id);
  },
  async setFire(id: string, fire: boolean) {
    const bin = await this.getById(id);
    if (!bin) return null;
    await getDb().collection('bins').updateOne(
      { bin_id: id },
      { $set: { status: binStatus(Number(bin.fill_pct ?? 0), fire) } }
    );
    return this.getById(id);
  },
  async updateState(id: string, fill_pct: number, status: string, temp_c: number | null, temp_delta: number | null, battery_v: number | null) {
    await getDb().collection('bins').updateOne(
      { bin_id: id },
      { $set: { fill_pct, status, temp_c, temp_delta_per_min: temp_delta, battery_v, last_seen: new Date() } }
    );
  },
};