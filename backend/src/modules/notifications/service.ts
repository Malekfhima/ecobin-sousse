import { notificationsRepo } from './repository.js';
import { realtime } from '../../realtime/index.js';
export const notificationsService = {
  list: (userId: number) => notificationsRepo.listForUser(userId),
  create: async (data: any) => { const n = await notificationsRepo.create(data); realtime.emitNotificationNew(n); return n; },
  markRead: (id: any) => notificationsRepo.markRead(id),
};