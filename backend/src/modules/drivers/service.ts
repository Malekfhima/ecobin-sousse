import { withTransaction } from '../../db/mongo.js';
import { conflict, orNotFound } from '../../utils/errors.js';
import { authRepo } from '../auth/repository.js';
import { authService, hashPassword } from '../auth/service.js';
import { notificationsService } from '../notifications/service.js';
import { routesRepo } from '../routes/repository.js';
import { driversRepo } from './repository.js';

const MISSING = 'Chauffeur introuvable.';

export const driversService = {
  async list() {
    const drivers = await driversRepo.list();
    const users = await authRepo.findByIds(drivers.flatMap((d) => (d.user_id ? [d.user_id] : [])));
    return drivers.map((d) => ({ ...d, email: (d.user_id && users.get(d.user_id)?.email) || null }));
  },
  async get(id: string) {
    const driver = orNotFound(await driversRepo.getById(id), MISSING);
    const user = driver.user_id ? await authRepo.findById(driver.user_id) : null;
    return { ...driver, email: user?.email ?? null };
  },
  /** Le compte de connexion et la fiche chauffeur sont crees ensemble, ou pas du tout. */
  async create({ email, password, ...fields }: any) {
    await authService.assertEmailFree(email);
    const passwordHash = await hashPassword(password);
    return withTransaction(async (session) => {
      const user = await authRepo.create({ email, passwordHash, role: 'driver', name: fields.name }, session);
      const driver = await driversRepo.create({ ...fields, user_id: user.id }, session);
      return { ...driver, email };
    });
  },
  async update(id: string, { email, ...fields }: any) {
    const current = orNotFound(await driversRepo.getById(id), MISSING);
    const userId = current.user_id;
    if (email && userId) await authService.assertEmailFree(email, userId);
    await withTransaction(async (session) => {
      await driversRepo.update(id, fields, session);
      if (userId) {
        await authRepo.update(
          userId,
          { ...(email && { email }), ...(fields.name && { name: fields.name }) },
          session
        );
      }
    });
    return this.get(id);
  },
  async remove(id: string) {
    const driver = orNotFound(await driversRepo.getById(id), MISSING);
    if (await routesRepo.findActiveByDriver(id, 'IN_PROGRESS')) {
      throw conflict('Ce chauffeur a une tournée en cours : clôturez-la d’abord.');
    }
    await withTransaction(async (session) => {
      await driversRepo.remove(id, session);
      if (driver.user_id) await authRepo.remove(driver.user_id, session);
    });
  },
  async reportTruckIssue(userId: string, message: string) {
    const driver = orNotFound(await driversRepo.getByUserId(userId), 'Aucune fiche chauffeur liée à ce compte.');
    return notificationsService.create({
      role_target: 'admin',
      type: 'TRUCK_ISSUE',
      title: `Camion ${driver.truck_id ?? 'non assigné'} — ${driver.name}`,
      body: message,
    });
  },
};
