import { getDb, toObjectId } from '../../db/mongo.js';

const trucks = () => getDb().collection('trucks');

/** Un camion se retrouve par identifiant Mongo ou par code (ex : BEN-01). */
function filterFor(id: string) {
  const _id = toObjectId(id);
  return _id ? { _id } : { code: id };
}

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id.toString() as string,
    code: doc.code as string,
    plate: (doc.plate ?? null) as string | null,
    capacity_m3: (doc.capacity_m3 ?? null) as number | null,
    fuel_pct: (doc.fuel_pct ?? null) as number | null,
    status: (doc.status ?? 'Disponible') as string,
  };
}

export const trucksRepo = {
  toApi,
  async list() {
    const docs = await trucks().find({}).sort({ code: 1 }).toArray();
    return docs.map((d) => toApi(d)!);
  },
  async getById(id: string) {
    return toApi(await trucks().findOne(filterFor(id)));
  },
  async create(data: { code: string; plate: string; capacity_m3: number; fuel_pct: number; status: string }) {
    const { code, plate, capacity_m3, fuel_pct, status } = data;
    const doc = { code, plate, capacity_m3, fuel_pct, status };
    const res = await trucks().insertOne(doc);
    return toApi({ _id: res.insertedId, ...doc })!;
  },
  async update(id: string, data: Record<string, unknown>) {
    if (Object.keys(data).length) await trucks().updateOne(filterFor(id), { $set: data });
    return this.getById(id);
  },
  async remove(id: string) {
    await trucks().deleteOne(filterFor(id));
  },
};
