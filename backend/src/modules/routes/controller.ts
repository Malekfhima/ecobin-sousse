import type { Request, Response } from 'express';
import { routesService } from './service.js';

export const routesController = {
  async optimize(req: any, res: Response) {
    const driverId = req.body.driver_id ?? req.user?.driverId ?? req.user?.sub ?? '1';
    const truckId = req.body.truck_id ?? 'BEN-01';
    const route = await routesService.optimize(driverId, truckId);
    res.status(201).json({ data: route });
  },
  async list(_req: any, res: Response) { res.json({ data: await routesService.list() }); },
  async get(req: Request, res: Response) { const r = await routesService.get(req.params.id); if (!r) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }); res.json({ data: r }); },
  async today(req: any, res: Response) { res.json({ data: await routesService.today(req.user?.driverId ?? req.user?.sub) }); },
  async start(req: Request, res: Response) { res.json({ data: await routesService.start(req.params.id) }); },
  async finish(req: Request, res: Response) { res.json({ data: await routesService.finish(req.params.id) }); },
  async collect(req: Request, res: Response) {
    await routesService.collect(req.params.id, req.params.binId);
    res.json({ ok: true });
  },
};