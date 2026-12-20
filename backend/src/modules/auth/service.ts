import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { authRepo } from './repository.js';

export const authService = {
  async login(email: string, password: string) {
    const user = await authRepo.findByEmail(email);
    if (!user) throw Object.assign(new Error('Invalid credentials'), { status: 401, code: 'INVALID_CREDENTIALS' });
    const ok = await bcrypt.compare(password, (user as any).password_hash);
    if (!ok) throw Object.assign(new Error('Invalid credentials'), { status: 401, code: 'INVALID_CREDENTIALS' });
    const id = (user as any)._id.toString();
    const token = jwt.sign({ sub: id, email: user.email, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
    return { token, user: { id, email: user.email, role: user.role, name: user.name } };
  },
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await authRepo.findRawById(userId);
    if (!user) throw Object.assign(new Error('User not found'), { status: 404, code: 'NOT_FOUND' });
    const ok = await bcrypt.compare(currentPassword, (user as any).password_hash);
    if (!ok) throw Object.assign(new Error('Invalid current password'), { status: 401, code: 'INVALID_PASSWORD' });
    const hash = await bcrypt.hash(newPassword, 10);
    await authRepo.updatePassword(userId, hash);
    return { ok: true };
  },
  async adminSetPassword(userId: string, newPassword: string) {
    const user = await authRepo.findRawById(userId);
    if (!user) throw Object.assign(new Error('User not found'), { status: 404, code: 'NOT_FOUND' });
    const hash = await bcrypt.hash(newPassword, 10);
    await authRepo.updatePassword(userId, hash);
    return { ok: true };
  },
  async register(email: string, password: string, name: string, role: any) {
    const n = await authRepo.count();
    if (n > 0 && role !== 'citizen') role = 'citizen';
    const existing = await authRepo.findByEmail(email);
    if (existing) throw Object.assign(new Error('Email already used'), { status: 409, code: 'EMAIL_EXISTS' });
    const hash = await bcrypt.hash(password, 10);
    const user = await authRepo.create(email, hash, role, name);
    const id = (user as any)._id.toString();
    const token = jwt.sign({ sub: id, email, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
    return { token, user: { id, email, role, name } };
  },
  async createUserByAdmin(email: string, password: string, name: string, role: 'citizen' | 'driver' | 'admin') {
    const existing = await authRepo.findByEmail(email);
    if (existing) throw Object.assign(new Error('Email already used'), { status: 409, code: 'EMAIL_EXISTS' });
    const hash = await bcrypt.hash(password, 10);
    const user = await authRepo.create(email, hash, role, name);
    const id = (user as any)._id.toString();
    return { id, email, role, name };
  },
};