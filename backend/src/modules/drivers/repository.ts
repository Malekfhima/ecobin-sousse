import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id?.toString(),
    user_id: doc.user_id ? doc.user_id.toString() : null,
    name: doc.name,
    phone: doc.phone ?? null,
    license: doc.license ?? null,
    truck_id: doc.truck_id ?? null,
    status: doc.status ?? null,
  };
}

export const driversRepo = {
  toApi,
  async list() {
    const docs = await getDb().collection('drivers').find({}).sort({ _id: 1 }).toArray();
    return docs.map(toApi);
  },
  async getById(id: string) {
    if (!ObjectId.isValid(id)) return null;
    const doc = await getDb().collection('drivers').findOne({ _id: new ObjectId(id) });
    return toApi(doc);
  },
  async create(data: any) {
    const res = await getDb().collection('drivers').insertOne({
      user_id: data.user_id ?? null,
      name: data.name,
      phone: data.phone ?? null,
      license: data.license ?? null,
      truck_id: data.truck_id ?? null,
      status: data.status ?? 'Disponible',
    });
    return toApi({ _id: res.insertedId, ...data });
  },
  async update(id: string, data: any) {
    if (!ObjectId.isValid(id)) return null;
    const set: any = {};
    if (data.name !== undefined) set.name = data.name;
    if (data.phone !== undefined) set.phone = data.phone;
    if (data.license !== undefined) set.license = data.license;
    if (data.truck_id !== undefined) set.truck_id = data.truck_id;
    if (data.status !== undefined) set.status = data.status;
    if (data.user_id !== undefined) set.user_id = data.user_id;
    if (Object.keys(set).length) {
      await getDb().collection('drivers').updateOne({ _id: new ObjectId(id) }, { $set: set });
    }
    return this.getById(id);
  },
  async remove(id: string) {
    if (!ObjectId.isValid(id)) return;
    await getDb().collection('drivers').deleteOne({ _id: new ObjectId(id) });
  },
};