import type { Request, Response } from "express";
import { notificationsService } from "./service.js";
export const notificationsController = {
  async list(req: any, res: Response) {
    res.json({ data: await notificationsService.list(req.user.sub) });
  },
  async markRead(req: Request, res: Response) {
    res.json({
      data: await notificationsService.markRead(req.params.id),
    });
  },
};
