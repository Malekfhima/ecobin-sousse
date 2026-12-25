import type { ObjectId } from 'mongodb';
import { getDb, toObjectId } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';

const OPEN = { $in: ['NEW', 'IN_PROGRESS'] };
const alerts = () => getDb().collection('alerts');

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id.toString() as string,
    bin_id: doc.bin_id as string,
    type: doc.type as string,
    status: doc.status as string,
    created_at: toIso(doc.created_at),
    acknowledged_at: toIso(doc.acknowledged_at),
    resolved_at: toIso(doc.resolved_at),
    assigned_driver_id: doc.assigned_driver_id ? String(doc.assigned_driver_id) : null,
  };
}

async function updateOne(id: string, set: Record<string, unknown>) {
  const _id = toObjectId(id);
  if (!_id) return null;
  return toApi(await alerts().findOneAndUpdate({ _id }, { $set: set }, { returnDocument: 'after' }));
}

export const alertsRepo = {
  toApi,
  async list(filters: { status?: string; bin_id?: string } = {}) {
    const query: Record<string, unknown> = {};
    if (filters.status) query.status = filters.status;
    if (filters.bin_id) query.bin_id = filters.bin_id;
    const docs = await alerts().aggregate([
      { $match: query },
      { $sort: { created_at: -1 } },
      { $limit: 500 },
      { $lookup: { from: 'bins', localField: 'bin_id', foreignField: 'bin_id', as: 'bin' } },
      { $lookup: { from: 'drivers', localField: 'assigned_driver_id', foreignField: '_id', as: 'driver' } },
    ]).toArray();
    return docs.map((d: any) => ({
      ...toApi(d)!,
      address: d.bin[0]?.address ?? null,
      district: d.bin[0]?.district ?? null,
      assigned_driver_name: d.driver[0]?.name ?? null,
    }));
  },
  async getById(id: string) {
    const _id = toObjectId(id);
    return _id ? toApi(await alerts().findOne({ _id })) : null;
  },
  async openExists(binId: string, type: string) {
    return (await alerts().countDocuments({ bin_id: binId, type, status: OPEN }, { limit: 1 })) > 0;
  },
  /** Bacs ayant une alerte incendie non resolue. */
  async openFireBinIds(): Promise<Set<string>> {
    return new Set(await alerts().distinct('bin_id', { type: 'FIRE', status: OPEN }));
  },
  async create(binId: string, type: string) {
    const doc = {
      bin_id: binId, type, status: 'NEW', created_at: new Date(),
      acknowledged_at: null, resolved_at: null, assigned_driver_id: null,
    };
    try {
      const res = await alerts().insertOne(doc);
      return toApi({ _id: res.insertedId, ...doc });
    } catch (e: any) {
      if (e?.code === 11000) return null; // une alerte ouverte existe deja
      throw e;
    }
  },
  updateStatus(id: string, status: string) {
    const set: Record<string, unknown> = { status };
    if (status === 'NEW') Object.assign(set, { acknowledged_at: null, resolved_at: null, assigned_driver_id: null });
    if (status === 'IN_PROGRESS') Object.assign(set, { acknowledged_at: new Date(), resolved_at: null });
    if (status === 'RESOLVED') set.resolved_at = new Date();
    return updateOne(id, set);
  },
  assign(id: string, driverId: ObjectId) {
    return updateOne(id, { assigned_driver_id: driverId, status: 'IN_PROGRESS', acknowledged_at: new Date() });
  },
  async resolveByBin(binId: string, types: string[]) {
    await alerts().updateMany(
      { bin_id: binId, type: { $in: types }, status: OPEN },
      { $set: { status: 'RESOLVED', resolved_at: new Date() } }
    );
  },
  async removeByBin(binId: string) {
    await alerts().deleteMany({ bin_id: binId });
  },
};
