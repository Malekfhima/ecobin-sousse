import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { Role } from '../../types/index.js';
import { badRequest, conflict, HttpError, orNotFound } from '../../utils/errors.js';
import { authRepo, type PublicUser } from './repository.js';

export interface NewUser {
  email: string;
  password: string;
  name: string;
  role: Role;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 10);

function session(user: PublicUser) {
  const token = jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  });
  return { token, user };
}

export const authService = {
  async login(email: string, password: string) {
    const user = await authRepo.findByEmail(email);
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) throw new HttpError(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect.');
    return session(authRepo.toApi(user)!);
  },
  async me(userId: string) {
    const user = await authRepo.findById(userId);
    if (!user) throw new HttpError(401, 'UNAUTHORIZED', 'Ce compte n’existe plus.');
    return user;
  },
  /**
   * Inscription publique : toujours citoyen, sauf pour creer le tout premier
   * administrateur. Les autres comptes sont crees par un administrateur.
   */
  async register(data: NewUser) {
    if (data.role !== 'citizen' && (data.role !== 'admin' || (await authRepo.hasAdmin()))) {
      throw new HttpError(403, 'ADMIN_EXISTS', 'Seul un administrateur peut créer ce type de compte.');
    }
    return session(await this.createUser(data));
  },
  async createUser({ email, password, name, role }: NewUser) {
    await this.assertEmailFree(email);
    return authRepo.create({ email, passwordHash: await hashPassword(password), role, name });
  },
  async assertEmailFree(email: string, exceptUserId?: string) {
    const existing = await authRepo.findByEmail(email);
    if (existing && existing._id.toString() !== exceptUserId) {
      throw conflict('Cette adresse e-mail est déjà utilisée.', 'EMAIL_EXISTS');
    }
  },
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = orNotFound(await authRepo.findRawById(userId), 'Utilisateur introuvable.');
    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      throw badRequest('Mot de passe actuel incorrect.', 'INVALID_PASSWORD');
    }
    await this.setPassword(userId, newPassword);
  },
  async setPassword(userId: string, newPassword: string) {
    orNotFound(await authRepo.findById(userId), 'Utilisateur introuvable.');
    await authRepo.update(userId, { password_hash: await hashPassword(newPassword) });
  },
};
