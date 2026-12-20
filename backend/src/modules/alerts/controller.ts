import type { Request, Response } from 'express';
import { alertsService } from './service.js';

export const alertsController = {
  async list(req: Request, res: Response) {
    const data = await alertsService.list(req.query as any);
    res.json({ data });
  },
  async update(req: Request, res: Response) {
    const alert = await alertsService.updateStatus(req.params.id, req.body.status);
    res.json({ data: alert });
  },
  async assign(req: Request, res: Response) {
    const alert = await alertsService.assign(req.params.id, req.body.driver_id);
    res.json({ data: alert });
  },
};