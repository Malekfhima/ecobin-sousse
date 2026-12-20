import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  const pos = doc.position?.coordinates;
  return {
    id: doc._id?.toString(),
    tracking_number: doc.tracking_number,
    user_id: doc.user_id ? doc.user_id.toString() : null,
    citizen_id: doc.user_id ? doc.user_id.toString() : null,
    bin_id: doc.bin_id ?? null,
    type: doc.type,
    description: doc.description ?? null,
    photo_url: doc.photo_url ?? null,
    gps_lat: pos ? pos[1] : doc.gps_lat ?? null,
    gps_lng: pos ? pos[0] : doc.gps_lng ?? null,
    status: doc.status,
    created_at: doc.created_at instanceof Date ? doc.created_at.toISOString() : doc.created_at,
    updated_at: doc.updated_at instanceof Date ? doc.updated_at.toISOString() : doc.updated_at,
  };
}

export const reportsRepo = {
  toApi,
  async create(data: any) {
    const tracking = 'TRK-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const now = new Date();
    const doc: any = {
      tracking_number: tracking,
      user_id: data.citizen_id ?? data.user_id ?? null,
      bin_id: data.bin_id ?? null,
      type: data.type,
      description: data.description ?? null,
      photo_url: data.photo_url ?? null,
      status: 'RECEIVED',
      created_at: now,
      updated_at: now,
    };
    if (data.lat != null && data.lng != null) {
      doc.position = { type: 'Point', coordinates: [Number(data.lng), Number(data.lat)] };
      doc.gps_lat = Number(data.lat);
      doc.gps_lng = Number(data.lng);
    }
    const res = await getDb().collection('reports').insertOne(doc);
    return toApi({ _id: res.insertedId, ...doc });
  },
  async listMine(userId: any) {
    const docs = await getDb().collection('reports').find({ user_id: String(userId) }).sort({ created_at: -1 }).toArray();
    return docs.map(toApi);
  },
  async listAll() {
    const docs = await getDb().collection('reports').find({}).sort({ created_at: -1 }).toArray();
    return docs.map(toApi);
  },
  async update(id: string, data: any) {
    if (!ObjectId.isValid(id)) return null;
    const set: any = { updated_at: new Date() };
    if (data.status) set.status = data.status;
    const doc = await getDb().collection('reports').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: set },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
};