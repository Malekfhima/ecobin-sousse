import type { Request, Response } from 'express';
import { reportsService } from './service.js';
import path from 'node:path';

export const reportsController = {
  async create(req: any, res: Response) {
    const photoUrl = req.file ? `/uploads/${path.basename(req.file.path)}` : null;
    const report = await reportsService.create({
      citizen_id: req.user?.sub,
      type: req.body.type,
      description: req.body.description,
      bin_id: req.body.bin_id,
      lat: req.body.lat,
      lng: req.body.lng,
      photo_url: photoUrl,
    });
    res.status(201).json({ data: report });
  },
  async mine(req: any, res: Response) {
    res.json({ data: await reportsService.mine(req.user.sub) });
  },
  async list(_req: any, res: Response) {
    res.json({ data: await reportsService.all() });
  },
  async update(req: Request, res: Response) {
    const r = await reportsService.update(req.params.id, req.body);
    res.json({ data: r });
  },
};