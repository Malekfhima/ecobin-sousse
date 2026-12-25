import type { Request, Response } from 'express';
import { binsService } from './service.js';

export const binsController = {
  async list(req: Request, res: Response) {
    res.json({ data: await binsService.list(req.query) });
  },
  async get(req: Request, res: Response) {
    res.json({ data: await binsService.get(req.params.id) });
  },
  async history(req: Request, res: Response) {
    res.json({ data: await binsService.history(req.params.id, Number(req.query.hours)) });
  },
  async nearest(req: Request, res: Response) {
    const { lat, lng, limit } = req.query as any;
    res.json({ data: await binsService.nearest(lat, lng, limit) });
  },
  async create(req: Request, res: Response) {
    res.status(201).json({ data: await binsService.create(req.body) });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await binsService.update(req.params.id, req.body) });
  },
  async remove(req: Request, res: Response) {
    await binsService.remove(req.params.id);
    res.status(204).send();
  },
};
