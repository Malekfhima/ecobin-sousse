import crypto from 'node:crypto';
import { getDb, toObjectId } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';

const reports = () => getDb().collection('reports');

export interface NewReport {
  user_id: string;
  type: string;
  description?: string;
  bin_id?: string;
  lat?: number;
  lng?: number;
  photo_url: string | null;
}

function toApi(doc: any) {
  if (!doc) return null;
  const [lng, lat] = doc.position?.coordinates ?? [null, null];
  return {
    id: doc._id.toString() as string,
    tracking_number: doc.tracking_number as string,
    user_id: doc.user_id ? String(doc.user_id) : null,
    citizen_id: doc.user_id ? String(doc.user_id) : null,
    bin_id: (doc.bin_id ?? null) as string | null,
    type: doc.type as string,
    description: (doc.description ?? null) as string | null,
    photo_url: (doc.photo_url ?? null) as string | null,
    gps_lat: lat as number | null,
    gps_lng: lng as number | null,
    status: doc.status as string,
    created_at: toIso(doc.created_at),
    updated_at: toIso(doc.updated_at),
  };
}

export const reportsRepo = {
  toApi,
  async create(data: NewReport) {
    const now = new Date();
    const doc: Record<string, unknown> = {
      tracking_number: 'TRK-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      user_id: data.user_id,
      bin_id: data.bin_id ?? null,
      type: data.type,
      description: data.description ?? null,
      photo_url: data.photo_url,
      status: 'RECEIVED',
      created_at: now,
      updated_at: now,
    };
    if (data.lat !== undefined && data.lng !== undefined) {
      doc.position = { type: 'Point', coordinates: [data.lng, data.lat] };
    }
    const res = await reports().insertOne(doc);
    return toApi({ _id: res.insertedId, ...doc })!;
  },
  async listMine(userId: string) {
    const docs = await reports().find({ user_id: userId }).sort({ created_at: -1 }).toArray();
    return docs.map((d) => toApi(d)!);
  },
  async listAll() {
    const docs = await reports().find({}).sort({ created_at: -1 }).limit(500).toArray();
    return docs.map((d) => toApi(d)!);
  },
  async updateStatus(id: string, status: string) {
    const _id = toObjectId(id);
    if (!_id) return null;
    const doc = await reports().findOneAndUpdate(
      { _id },
      { $set: { status, updated_at: new Date() } },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
};
