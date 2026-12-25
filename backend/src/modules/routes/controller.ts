import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { routesService } from './service.js';

export const routesController = {
  async optimize(req: Request, res: Response) {
    res.status(req.body.preview ? 200 : 201).json({ data: await routesService.optimize(req.body) });
  },
  async list(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.list(req.user!) });
  },
  async get(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.get(req.params.id, req.user!) });
  },
  async today(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.today(req.user!) });
  },
  async start(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.start(req.params.id, req.user!) });
  },
  async finish(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.finish(req.params.id, req.user!) });
  },
  async collect(req: AuthRequest, res: Response) {
    res.json({ data: await routesService.collect(req.params.id, req.params.binId, req.user!) });
  },
};
