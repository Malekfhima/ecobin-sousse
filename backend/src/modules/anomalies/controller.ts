import type { Request, Response } from 'express';
import { anomaliesService } from './service.js';

export const anomaliesController = {
  async list(req: Request, res: Response) {
    res.json({ data: await anomaliesService.list(req.query) });
  },
  async get(req: Request, res: Response) {
    res.json({ data: await anomaliesService.get(req.params.id) });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await anomaliesService.close(req.params.id, req.body.status) });
  },
};
