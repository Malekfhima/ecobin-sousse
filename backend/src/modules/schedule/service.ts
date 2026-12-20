import { scheduleRepo } from './repository.js';
export const scheduleService = { list: (d?: string) => scheduleRepo.byDistrict(d) };