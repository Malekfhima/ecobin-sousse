import { getDb } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';
import type { ModelInfo, Prediction } from './aiClient.js';

export interface PredictionContext {
  generated_at: string;
  model_version: string | null;
  data_source: 'real' | 'synthetic' | null;
}

const predictions = () => getDb().collection('predictions');

function toApi(doc: any) {
  if (!doc) return null;
  const { _id, generated_at, ...rest } = doc;
  return { ...rest, generated_at: toIso(generated_at)! } as Prediction & PredictionContext;
}

export const predictionsRepo = {
  /** Une seule prediction par bac : la derniere. */
  async replaceAll(items: Prediction[], context: PredictionContext) {
    const generated_at = new Date(context.generated_at);
    if (items.length) {
      await predictions().bulkWrite(
        items.map((p) => ({
          replaceOne: { filter: { bin_id: p.bin_id }, replacement: { ...p, ...context, generated_at }, upsert: true },
        }))
      );
    }
    await predictions().deleteMany({ bin_id: { $nin: items.map((p) => p.bin_id) } });
  },
  async list() {
    return (await predictions().find({}).sort({ bin_id: 1 }).toArray()).map((d) => toApi(d)!);
  },
  async getByBin(binId: string) {
    return toApi(await predictions().findOne({ bin_id: binId }));
  },
  async removeByBin(binId: string) {
    await predictions().deleteMany({ bin_id: binId });
  },
  async saveModel(info: ModelInfo) {
    await getDb().collection('model_versions').updateOne(
      { version: info.version },
      { $set: { ...info, trained_at: new Date(info.trained_at) } },
      { upsert: true }
    );
  },
};
