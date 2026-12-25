import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { driversService } from './service.js';

export const driversController = {
  async list(_req: Request, res: Response) {
    res.json({ data: await driversService.list() });
  },
  async get(req: Request, res: Response) {
    res.json({ data: await driversService.get(req.params.id) });
  },
  async create(req: Request, res: Response) {
    res.status(201).json({ data: await driversService.create(req.body) });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await driversService.update(req.params.id, req.body) });
  },
  async remove(req: Request, res: Response) {
    await driversService.remove(req.params.id);
    res.status(204).send();
  },
  async reportTruckIssue(req: AuthRequest, res: Response) {
    res.status(201).json({ data: await driversService.reportTruckIssue(req.user!.sub, req.body.message) });
  },
};
