import type { ClientSession } from 'mongodb';
import { getDb, toObjectId } from '../../db/mongo.js';

const drivers = () => getDb().collection('drivers');

export interface DriverFields {
  user_id?: string | null;
  name?: string;
  phone?: string | null;
  license?: string | null;
  truck_id?: string | null;
  status?: string;
}

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id.toString() as string,
    user_id: doc.user_id ? String(doc.user_id) : null,
    name: doc.name as string,
    phone: (doc.phone ?? null) as string | null,
    license: (doc.license ?? null) as string | null,
    truck_id: (doc.truck_id ?? null) as string | null,
    status: (doc.status ?? 'Disponible') as string,
  };
}

export const driversRepo = {
  toApi,
  async list() {
    const docs = await drivers().find({}).sort({ name: 1 }).toArray();
    return docs.map((d) => toApi(d)!);
  },
  async getById(id: string) {
    const _id = toObjectId(id);
    return _id ? toApi(await drivers().findOne({ _id })) : null;
  },
  async getByUserId(userId: string) {
    return toApi(await drivers().findOne({ user_id: userId }));
  },
  async create(data: DriverFields, session?: ClientSession) {
    const doc = {
      user_id: data.user_id ?? null,
      name: data.name,
      phone: data.phone ?? null,
      license: data.license ?? null,
      truck_id: data.truck_id || null,
      status: data.status ?? 'Disponible',
    };
    const res = await drivers().insertOne(doc, { session });
    return toApi({ _id: res.insertedId, ...doc })!;
  },
  async update(id: string, data: DriverFields, session?: ClientSession) {
    const _id = toObjectId(id);
    if (!_id) return null;
    const set: Record<string, unknown> = {};
    for (const key of ['name', 'phone', 'license', 'truck_id', 'status', 'user_id'] as const) {
      if (data[key] !== undefined) set[key] = data[key] === '' ? null : data[key];
    }
    if (Object.keys(set).length) await drivers().updateOne({ _id }, { $set: set }, { session });
    return toApi(await drivers().findOne({ _id }, { session }));
  },
  async unassignTruck(truckCode: string) {
    await drivers().updateMany({ truck_id: truckCode }, { $set: { truck_id: null } });
  },
  async remove(id: string, session?: ClientSession) {
    const _id = toObjectId(id);
    if (_id) await drivers().deleteOne({ _id }, { session });
  },
};
