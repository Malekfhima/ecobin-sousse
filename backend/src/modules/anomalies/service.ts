import { realtime } from '../../realtime/index.js';
import { orNotFound } from '../../utils/errors.js';
import type { DetectedAnomaly } from '../predictions/aiClient.js';
import { anomaliesRepo, type AnomalyStatus } from './repository.js';

const MISSING = 'Anomalie introuvable.';

/** Etats du capteur : ils se terminent d'eux-memes quand il remarche. Les autres sont des evenements. */
const SELF_CLOSING = ['SENSOR_OFFLINE', 'SENSOR_STUCK'];

export const anomaliesService = {
  list: (filter: { status?: string; bin_id?: string }) => anomaliesRepo.list(filter),
  get: async (id: string) => orNotFound(await anomaliesRepo.getById(id), MISSING),
  close: async (id: string, status: AnomalyStatus) => orNotFound(await anomaliesRepo.close(id, status), MISSING),
  async sync(detected: DetectedAnomaly[]) {
    await anomaliesRepo.closeMissing(SELF_CLOSING, detected);
    for (const item of detected) {
      const created = await anomaliesRepo.record(item);
      if (created) realtime.emitAnomaly(created);
    }
  },
};
