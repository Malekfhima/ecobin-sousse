import { env } from '../../config/env.js';
import { toObjectId } from '../../db/mongo.js';
import { realtime } from '../../realtime/index.js';
import { conflict, orNotFound } from '../../utils/errors.js';
import { binsRepo } from '../bins/repository.js';
import { driversRepo } from '../drivers/repository.js';
import { notificationsService } from '../notifications/service.js';
import { alertsRepo } from './repository.js';
import { evaluateAlerts, type TelemetryInput } from './rules.js';

const MISSING = 'Alerte introuvable.';

async function assertOpen(id: string) {
  const alert = orNotFound(await alertsRepo.getById(id), MISSING);
  if (alert.status === 'RESOLVED') throw conflict('Cette alerte est déjà résolue.');
  return alert;
}

export const alertsService = {
  thresholds: () => ({
    full: env.FULL_THRESHOLD,
    fireTemp: env.FIRE_TEMP_THRESHOLD,
    fireDelta: env.FIRE_DELTA_THRESHOLD,
    lowBattery: env.LOW_BATTERY_THRESHOLD,
  }),
  /** Ouvre une alerte, sauf s'il y en a deja une du meme type sur ce bac. */
  async raise(binId: string, type: string) {
    if (await alertsRepo.openExists(binId, type)) return null;
    const alert = await alertsRepo.create(binId, type);
    if (alert) realtime.emitAlertNew(alert);
    return alert;
  },
  async processTelemetry(binId: string, t: TelemetryInput) {
    const created = [];
    for (const type of evaluateAlerts(t, this.thresholds())) {
      const alert = await this.raise(binId, type);
      if (alert) created.push(alert);
    }
    return created;
  },
  list: (filters: { status?: string; bin_id?: string }) => alertsRepo.list(filters),
  async updateStatus(id: string, status: string) {
    const alert = orNotFound(await alertsRepo.updateStatus(id, status), MISSING);
    if (alert.type === 'FIRE') {
      const bin = await binsRepo.setFire(alert.bin_id, status !== 'RESOLVED');
      if (bin) realtime.emitBinUpdate(bin);
    }
    realtime.emitAlertUpdate(alert);
    return alert;
  },
  async assign(id: string, driverId: string) {
    await assertOpen(id);
    const driver = orNotFound(await driversRepo.getById(driverId), 'Chauffeur introuvable.');
    const alert = orNotFound(await alertsRepo.assign(id, toObjectId(driver.id)!), MISSING);
    realtime.emitAlertUpdate(alert);
    if (driver.user_id) {
      await notificationsService.create({
        user_id: driver.user_id,
        type: 'ALERT_ASSIGNED',
        title: `Alerte assignée : ${alert.bin_id}`,
        body: 'La municipalité vous a confié cette intervention.',
      });
    }
    return alert;
  },
  /** Un chauffeur prend lui-meme l'alerte en charge. */
  async acknowledge(id: string, userId: string) {
    await assertOpen(id);
    const driver = orNotFound(await driversRepo.getByUserId(userId), 'Aucune fiche chauffeur liée à ce compte.');
    const alert = orNotFound(await alertsRepo.assign(id, toObjectId(driver.id)!), MISSING);
    realtime.emitAlertUpdate(alert);
    return alert;
  },
};
