import { getDb, toObjectId } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';
import type { DetectedAnomaly } from '../predictions/aiClient.js';

export type AnomalyStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';

const anomalies = () => getDb().collection('anomalies');

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id.toString() as string,
    bin_id: doc.bin_id as string,
    type: doc.type as string,
    severity: doc.severity as string,
    message: doc.message as string,
    method: doc.method as string,
    value: (doc.value ?? null) as number | null,
    status: doc.status as AnomalyStatus,
    detected_at: toIso(doc.detected_at)!,
    closed_at: toIso(doc.closed_at),
  };
}

export const anomaliesRepo = {
  async list(filter: { status?: string; bin_id?: string } = {}) {
    const query: Record<string, unknown> = {};
    if (filter.status) query.status = filter.status;
    if (filter.bin_id) query.bin_id = filter.bin_id;
    return (await anomalies().find(query).sort({ detected_at: -1 }).limit(500).toArray()).map((d) => toApi(d)!);
  },
  async getById(id: string) {
    const _id = toObjectId(id);
    return _id ? toApi(await anomalies().findOne({ _id })) : null;
  },
  /** Enregistre l'anomalie, sauf si elle est deja ouverte (mise a jour) ou deja traitee. */
  async record(a: DetectedAnomaly) {
    const { bin_id, type } = a;
    const doc = { ...a, detected_at: new Date(a.detected_at) };
    const open = await anomalies().updateOne({ bin_id, type, status: 'OPEN' }, { $set: doc });
    if (open.matchedCount) return null;
    if (await anomalies().countDocuments({ bin_id, type, detected_at: { $gte: doc.detected_at } }, { limit: 1 })) return null;
    const created = { ...doc, status: 'OPEN', closed_at: null };
    const { insertedId } = await anomalies().insertOne(created);
    return toApi({ _id: insertedId, ...created });
  },
  /** Ferme les anomalies ouvertes de ces types que l'analyse ne signale plus. */
  async closeMissing(types: string[], current: DetectedAnomaly[]) {
    for (const type of types) {
      const binIds = current.filter((a) => a.type === type).map((a) => a.bin_id);
      await anomalies().updateMany(
        { type, status: 'OPEN', bin_id: { $nin: binIds } },
        { $set: { status: 'RESOLVED', closed_at: new Date() } }
      );
    }
  },
  async close(id: string, status: AnomalyStatus) {
    const _id = toObjectId(id);
    if (!_id) return null;
    return toApi(
      await anomalies().findOneAndUpdate({ _id }, { $set: { status, closed_at: new Date() } }, { returnDocument: 'after' })
    );
  },
  async removeByBin(binId: string) {
    await anomalies().deleteMany({ bin_id: binId });
  },
};
