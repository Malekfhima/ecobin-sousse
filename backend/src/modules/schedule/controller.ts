import type { Request, Response } from 'express';
import { scheduleService } from './service.js';

export const scheduleController = {
  async list(req: Request, res: Response) {
    const { district } = req.query;
    res.json({ data: await scheduleService.list(typeof district === 'string' ? district : undefined) });
  },
};
