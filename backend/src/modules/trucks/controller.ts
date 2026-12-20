import type { Request, Response } from 'express';
import { trucksService } from './service.js';
export const trucksController = {
  async list(_req: Request, res: Response) { res.json({ data: await trucksService.list() }); },
  async get(req: Request, res: Response) { const t = await trucksService.get(req.params.id); if (!t) return res.status(404).json({ error:{code:'NOT_FOUND',message:'Truck not found'} }); res.json({ data: t }); },
  async create(req: Request, res: Response) { res.status(201).json({ data: await trucksService.create(req.body) }); },
  async update(req: Request, res: Response) { res.json({ data: await trucksService.update(req.params.id, req.body) }); },
  async remove(req: Request, res: Response) { await trucksService.remove(req.params.id); res.status(204).send(); },
};