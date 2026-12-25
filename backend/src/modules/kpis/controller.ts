import type { Request, Response } from 'express';
import { kpisService } from './service.js';

export const kpisController = {
  async summary(req: Request, res: Response) {
    res.json({ data: await kpisService.summary(Number(req.query.days)) });
  },
};
