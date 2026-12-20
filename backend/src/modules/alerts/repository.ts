import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id?.toString(),
    bin_id: doc.bin_id,
    type: doc.type,
    status: doc.status,
    created_at: doc.created_at instanceof Date ? doc.created_at.toISOString() : doc.created_at,
    acknowledged_at: doc.acknowledged_at instanceof Date ? doc.acknowledged_at.toISOString() : doc.acknowledged_at,
    resolved_at: doc.resolved_at instanceof Date ? doc.resolved_at.toISOString() : doc.resolved_at,
    assigned_driver_id: doc.assigned_driver_id ? doc.assigned_driver_id.toString() : null,
  };
}

export const alertsRepo = {
  toApi,
  async list(filters: { status?: string; bin_id?: string }) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.bin_id) query.bin_id = filters.bin_id;
    const docs = await getDb().collection('alerts').aggregate([
      { $match: query },
      { $lookup: { from: 'bins', localField: 'bin_id', foreignField: 'bin_id', as: 'bin' } },
      { $unwind: { path: '$bin', preserveNullAndEmptyArrays: true } },
      { $sort: { created_at: -1 } },
    ]).toArray();
    return docs.map((d: any) => ({ ...toApi(d), address: d.bin?.address, district: d.bin?.district }));
  },
  async getById(id: string) {
    if (!ObjectId.isValid(id)) return null;
    const doc = await getDb().collection('alerts').findOne({ _id: new ObjectId(id) });
    return toApi(doc);
  },
  async openExists(binId: string, type: string) {
    const doc = await getDb().collection('alerts').findOne({ bin_id: binId, type, status: { $in: ['NEW', 'IN_PROGRESS'] } });
    return !!doc;
  },
  async create(binId: string, type: string) {
    const now = new Date();
    try {
      const res = await getDb().collection('alerts').insertOne({
        bin_id: binId, type, status: 'NEW', created_at: now, acknowledged_at: null, resolved_at: null, assigned_driver_id: null,
      });
      return toApi({ _id: res.insertedId, bin_id: binId, type, status: 'NEW', created_at: now });
    } catch (e: any) {
      if (e?.code === 11000) return null; // duplicate open alert
      throw e;
    }
  },
  async updateStatus(id: string, status: string) {
    if (!ObjectId.isValid(id)) return null;
    const set: any = { status };
    if (status === 'IN_PROGRESS') set.acknowledged_at = new Date();
    if (status === 'RESOLVED') set.resolved_at = new Date();
    const doc = await getDb().collection('alerts').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: set },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
  async assign(id: string, driverId: string) {
    if (!ObjectId.isValid(id)) return null;
    const doc = await getDb().collection('alerts').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { assigned_driver_id: new ObjectId(driverId), status: 'IN_PROGRESS', acknowledged_at: new Date() } },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
  async resolveByBinType(binId: string, type: string) {
    await getDb().collection('alerts').updateMany(
      { bin_id: binId, type, status: { $ne: 'RESOLVED' } },
      { $set: { status: 'RESOLVED', resolved_at: new Date() } }
    );
  },
};