import { conflict, orNotFound } from '../../utils/errors.js';
import { alertsRepo } from '../alerts/repository.js';
import { anomaliesRepo } from '../anomalies/repository.js';
import { predictionsRepo } from '../predictions/repository.js';
import { binsRepo } from './repository.js';

const MISSING = 'Bac introuvable.';

export const binsService = {
  list: (filters: any) => binsRepo.list(filters),
  get: async (id: string) => orNotFound(await binsRepo.getById(id), MISSING),
  history: (id: string, hours: number) => binsRepo.history(id, hours),
  nearest: (lat: number, lng: number, limit: number) => binsRepo.nearest(lat, lng, limit),
  async create(data: any) {
    if (await binsRepo.getById(data.id)) throw conflict(`Le bac ${data.id} existe déjà.`);
    return binsRepo.create(data);
  },
  update: async (id: string, data: any) => orNotFound(await binsRepo.update(id, data), MISSING),
  async remove(id: string) {
    orNotFound(await binsRepo.getById(id), MISSING);
    await binsRepo.remove(id);
    await Promise.all([alertsRepo.removeByBin(id), predictionsRepo.removeByBin(id), anomaliesRepo.removeByBin(id)]);
  },
};
