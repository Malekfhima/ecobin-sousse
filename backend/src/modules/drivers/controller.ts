import type { Request, Response } from 'express';
import { driversService } from './service.js';
export const driversController = {
  async list(_req: Request, res: Response) { res.json({ data: await driversService.list() }); },
  async get(req: Request, res: Response) { const d = await driversService.get(req.params.id); if (!d) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Driver not found' } }); res.json({ data: d }); },
  async create(req: Request, res: Response) { res.status(201).json({ data: await driversService.create(req.body) }); },
  async update(req: Request, res: Response) { res.json({ data: await driversService.update(req.params.id, req.body) }); },
  async remove(req: Request, res: Response) { await driversService.remove(req.params.id); res.status(204).send(); },
};