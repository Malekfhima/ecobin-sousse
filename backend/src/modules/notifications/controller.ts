import type { Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { notificationsService } from './service.js';

export const notificationsController = {
  async list(req: AuthRequest, res: Response) {
    res.json({ data: await notificationsService.list(req.user!.sub, req.user!.role) });
  },
  async markRead(req: AuthRequest, res: Response) {
    res.json({ data: await notificationsService.markRead(req.params.id, req.user!.sub, req.user!.role) });
  },
};
