import type { Request, Response } from 'express';
import { binsService } from './service.js';

export const binsController = {
  async list(req: Request, res: Response) {
    const data = await binsService.list(req.query as any);
    res.json({ data });
  },
  async get(req: Request, res: Response) {
    const bin = await binsService.get(req.params.id);
    if (!bin) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Bin not found' } });
    res.json({ data: bin });
  },
  async history(req: Request, res: Response) {
    const hours = Number(req.query.hours ?? 24);
    const data = await binsService.history(req.params.id, hours);
    res.json({ data });
  },
  async nearest(req: Request, res: Response) {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const limit = Number(req.query.limit ?? 5);
    const data = await binsService.nearest(lat, lng, limit);
    res.json({ data });
  },
  async create(req: Request, res: Response) {
    const b = await binsService.create(req.body);
    res.status(201).json({ data: b });
  },
  async update(req: Request, res: Response) {
    const b = await binsService.update(req.params.id, req.body);
    res.json({ data: b });
  },
  async remove(req: Request, res: Response) {
    await binsService.remove(req.params.id);
    res.status(204).send();
  },
};