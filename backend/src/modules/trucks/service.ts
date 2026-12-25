import { conflict, orNotFound } from '../../utils/errors.js';
import { driversRepo } from '../drivers/repository.js';
import { trucksRepo } from './repository.js';

const MISSING = 'Camion introuvable.';

export const trucksService = {
  /** Le chauffeur affecte est deduit des fiches chauffeurs (source unique). */
  async list() {
    const [trucks, drivers] = await Promise.all([trucksRepo.list(), driversRepo.list()]);
    return trucks.map((t) => {
      const driver = drivers.find((d) => d.truck_id === t.code);
      return { ...t, driver_id: driver?.id ?? null, driver_name: driver?.name ?? null };
    });
  },
  get: async (id: string) => orNotFound(await trucksRepo.getById(id), MISSING),
  async create(data: any) {
    if (await trucksRepo.getById(data.code)) throw conflict(`Le camion ${data.code} existe déjà.`);
    return trucksRepo.create(data);
  },
  update: async (id: string, data: any) => orNotFound(await trucksRepo.update(id, data), MISSING),
  async remove(id: string) {
    const truck = orNotFound(await trucksRepo.getById(id), MISSING);
    if (truck.status === 'En tournée') throw conflict('Ce camion est en tournée.');
    await trucksRepo.remove(id);
    await driversRepo.unassignTruck(truck.code);
  },
};
