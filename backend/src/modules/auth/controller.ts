import type { Request, Response } from 'express';
import { authService } from './service.js';
import { authRepo } from './repository.js';

export const authController = {
  async login(req: Request, res: Response) {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json(result);
  },
  async register(req: Request, res: Response) {
    const { email, password, name, role } = req.body;
    const result = await authService.register(email, password, name, role);
    res.status(201).json(result);
  },
  async createUser(req: any, res: Response) {
    const { email, password, name, role } = req.body;
    const result = await authService.createUserByAdmin(email, password, name, role);
    res.status(201).json({ data: result });
  },
  async me(req: any, res: Response) {
    const user = await authRepo.findById(req.user.sub);
    res.json({ user });
  },
  async changePassword(req: any, res: Response) {
    const { current_password, new_password } = req.body;
    await authService.changePassword(req.user.sub, current_password, new_password);
    res.json({ ok: true });
  },
  async adminSetPassword(req: any, res: Response) {
    const { password } = req.body;
    await authService.adminSetPassword(req.params.id, password);
    res.json({ ok: true });
  },
  async listUsers(_req: any, res: Response) {
    res.json({ data: await authRepo.list() });
  },
};