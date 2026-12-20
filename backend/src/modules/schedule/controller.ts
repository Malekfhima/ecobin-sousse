import type { Request, Response } from 'express';
import { scheduleService } from './service.js';
export const scheduleController = {
  async list(req: Request, res: Response) { res.json({ data: await scheduleService.list(req.query.district as string) }); },
};