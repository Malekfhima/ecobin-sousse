import type { Request, Response } from 'express';
import type { AuthRequest } from '../../middlewares/auth.js';
import { authRepo } from './repository.js';
import { authService } from './service.js';

export const authController = {
  async login(req: Request, res: Response) {
    res.json(await authService.login(req.body.email, req.body.password));
  },
  async register(req: Request, res: Response) {
    res.status(201).json(await authService.register(req.body));
  },
  async createUser(req: Request, res: Response) {
    res.status(201).json({ data: await authService.createUser(req.body) });
  },
  async me(req: AuthRequest, res: Response) {
    res.json({ user: await authService.me(req.user!.sub) });
  },
  async changePassword(req: AuthRequest, res: Response) {
    await authService.changePassword(req.user!.sub, req.body.current_password, req.body.new_password);
    res.json({ ok: true });
  },
  async forgotPassword(req: Request, res: Response) {
    authService.forgotPassword(req.body.email);
    res.json({ ok: true });
  },
  async resetPassword(req: Request, res: Response) {
    await authService.resetPassword(req.body.email, req.body.code, req.body.new_password);
    res.json({ ok: true });
  },
  async adminSetPassword(req: Request, res: Response) {
    await authService.setPassword(req.params.id, req.body.password);
    res.json({ ok: true });
  },
  async listUsers(_req: Request, res: Response) {
    res.json({ data: await authRepo.list() });
  },
};
