import { trucksRepo } from './repository.js';
export const trucksService = {
  list: () => trucksRepo.list(),
  get: (id: string) => trucksRepo.getById(id),
  create: (d: any) => trucksRepo.create(d),
  update: (id: string, d: any) => trucksRepo.update(id, d),
  remove: (id: string) => trucksRepo.remove(id),
};