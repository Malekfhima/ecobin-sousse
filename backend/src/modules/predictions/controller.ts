import type { Request, Response } from 'express';
import { predictionsService } from './service.js';

export const predictionsController = {
  async list(_req: Request, res: Response) {
    res.json({ data: await predictionsService.list() });
  },
  async summary(_req: Request, res: Response) {
    res.json({ data: await predictionsService.summary() });
  },
  async getByBin(req: Request, res: Response) {
    res.json({ data: await predictionsService.getByBin(req.params.id) });
  },
  async model(_req: Request, res: Response) {
    res.json({ data: await predictionsService.model() });
  },
  async fill(_req: Request, res: Response) {
    await predictionsService.refresh();
    res.json({ data: await predictionsService.list() });
  },
  async train(req: Request, res: Response) {
    res.json({ data: await predictionsService.train(req.body.source) });
  },
};
