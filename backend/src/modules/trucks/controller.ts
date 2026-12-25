import type { Request, Response } from 'express';
import { trucksService } from './service.js';

export const trucksController = {
  async list(_req: Request, res: Response) {
    res.json({ data: await trucksService.list() });
  },
  async get(req: Request, res: Response) {
    res.json({ data: await trucksService.get(req.params.id) });
  },
  async create(req: Request, res: Response) {
    res.status(201).json({ data: await trucksService.create(req.body) });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await trucksService.update(req.params.id, req.body) });
  },
  async remove(req: Request, res: Response) {
    await trucksService.remove(req.params.id);
    res.status(204).send();
  },
};
