import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { alertsService } from './service.js';

export const alertsController = {
  async list(req: Request, res: Response) {
    res.json({ data: await alertsService.list(req.query) });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await alertsService.updateStatus(req.params.id, req.body.status) });
  },
  async assign(req: Request, res: Response) {
    res.json({ data: await alertsService.assign(req.params.id, req.body.driver_id) });
  },
  async acknowledge(req: AuthRequest, res: Response) {
    res.json({ data: await alertsService.acknowledge(req.params.id, req.user!.sub) });
  },
};
