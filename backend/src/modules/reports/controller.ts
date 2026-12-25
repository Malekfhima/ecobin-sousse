import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { reportsService } from './service.js';

export const reportsController = {
  async create(req: AuthRequest, res: Response) {
    const report = await reportsService.create({
      ...req.body,
      user_id: req.user!.sub,
      photo_url: req.file ? `/uploads/${req.file.filename}` : null,
    });
    res.status(201).json({ data: report });
  },
  async mine(req: AuthRequest, res: Response) {
    res.json({ data: await reportsService.mine(req.user!.sub) });
  },
  async list(_req: Request, res: Response) {
    res.json({ data: await reportsService.all() });
  },
  async update(req: Request, res: Response) {
    res.json({ data: await reportsService.updateStatus(req.params.id, req.body.status) });
  },
};
