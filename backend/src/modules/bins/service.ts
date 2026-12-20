import { binsRepo } from './repository.js';

export const binsService = {
  list: (f: any) => binsRepo.list(f),
  get: (id: string) => binsRepo.getById(id),
  history: (id: string, hours: number) => binsRepo.history(id, hours),
  nearest: (lat: number, lng: number, limit: number) => binsRepo.nearest(lat, lng, limit),
  create: (data: any) => binsRepo.create(data),
  update: (id: string, data: any) => binsRepo.update(id, data),
  remove: (id: string) => binsRepo.remove(id),
};