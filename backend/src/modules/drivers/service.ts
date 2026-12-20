import { driversRepo } from './repository.js';
export const driversService = {
  list: () => driversRepo.list(),
  get: (id: string) => driversRepo.getById(id),
  create: (d: any) => driversRepo.create(d),
  update: (id: string, d: any) => driversRepo.update(id, d),
  remove: (id: string) => driversRepo.remove(id),
};