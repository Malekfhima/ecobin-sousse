import { reportsRepo } from './repository.js';
import { realtime } from '../../realtime/index.js';
export const reportsService = {
  async create(data: any) {
    const r = await reportsRepo.create(data);
    realtime.emitReportNew(r);
    return r;
  },
  mine: (id: number) => reportsRepo.listMine(id),
  all: () => reportsRepo.listAll(),
  update: (id: any, data: any) => reportsRepo.update(id, data),
};