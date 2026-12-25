import { realtime } from '../../realtime/index.js';
import type { Role } from '../../types/index.js';
import { orNotFound } from '../../utils/errors.js';
import { notificationsRepo, type NewNotification } from './repository.js';

export const notificationsService = {
  list: (userId: string, role: Role) => notificationsRepo.listForUser(userId, role),
  async create(data: NewNotification) {
    const notification = await notificationsRepo.create(data);
    realtime.emitNotificationNew(notification);
    return notification;
  },
  markRead: async (id: string, userId: string, role: Role) =>
    orNotFound(await notificationsRepo.markRead(id, userId, role), 'Notification introuvable.'),
};
