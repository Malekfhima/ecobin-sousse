import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id?.toString(),
    code: doc.code,
    plate: doc.plate ?? null,
    capacity_m3: doc.capacity_m3 ?? null,
    fuel_pct: doc.fuel_pct ?? null,
    status: doc.status ?? null,
    driver_id: doc.driver_id ? doc.driver_id.toString() : null,
    driver_name: doc.driver_name ?? null,
  };
}

export const trucksRepo = {
  toApi,
  async list() {
    const docs = await getDb().collection('trucks').find({}).sort({ code: 1 }).toArray();
    return docs.map(toApi);
  },
  async getById(id: string) {
    // allow lookup by _id or code
    let doc = null;
    if (ObjectId.isValid(id)) doc = await getDb().collection('trucks').findOne({ _id: new ObjectId(id) });
    if (!doc) doc = await getDb().collection('trucks').findOne({ code: id });
    return toApi(doc);
  },
  async create(data: any) {
    const res = await getDb().collection('trucks').insertOne({
      code: data.code ?? data.plate,
      plate: data.plate,
      capacity_m3: data.capacity_m3 ?? data.capacityM3 ?? null,
      fuel_pct: data.fuel_pct ?? 100,
      status: data.status ?? 'Disponible',
      driver_id: data.driver_id ?? null,
      driver_name: data.driver_name ?? null,
    });
    return toApi({ _id: res.insertedId, ...data });
  },
  async update(id: string, data: any) {
    const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { code: id };
    const set: any = {};
    if (data.plate !== undefined) set.plate = data.plate;
    if (data.code !== undefined) set.code = data.code;
    if (data.capacity_m3 !== undefined) set.capacity_m3 = data.capacity_m3;
    if (data.capacityM3 !== undefined) set.capacity_m3 = data.capacityM3;
    if (data.fuel_pct !== undefined) set.fuel_pct = data.fuel_pct;
    if (data.status !== undefined) set.status = data.status;
    if (data.driver_id !== undefined) set.driver_id = data.driver_id;
    if (data.driver_name !== undefined) set.driver_name = data.driver_name;
    if (Object.keys(set).length) {
      await getDb().collection('trucks').updateOne(filter, { $set: set });
    }
    return this.getById(id);
  },
  async remove(id: string) {
    const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { code: id };
    await getDb().collection('trucks').deleteOne(filter);
  },
};