import { alertsRepo } from './repository.js';
import { evaluateAlerts } from './rules.js';
import { env } from '../../config/env.js';
import { realtime } from '../../realtime/index.js';

export const alertsService = {
  thresholds() {
    return { full: env.FULL_THRESHOLD, fireTemp: env.FIRE_TEMP_THRESHOLD, fireDelta: env.FIRE_DELTA_THRESHOLD, lowBattery: env.LOW_BATTERY_THRESHOLD };
  },
  async processTelemetry(binId: string, t: any) {
    const types = evaluateAlerts(
      { fill_pct: t.fill_pct, temp_c: t.temp_c, temp_delta_per_min: t.temp_delta_per_min, battery_v: t.battery_v },
      this.thresholds()
    );
    const created: any[] = [];
    for (const type of types) {
      const exists = await alertsRepo.openExists(binId, type);
      if (exists) continue;
      const alert = await alertsRepo.create(binId, type);
      if (!alert) continue;
      created.push(alert);
      realtime.emitAlertNew(alert);
      if (type === 'FIRE') realtime.emitFire(alert);
    }
    return created;
  },
  async list(filters: any) { return alertsRepo.list(filters); },
  async updateStatus(id: string, status: string) {
    const alert = await alertsRepo.updateStatus(id, status);
    realtime.emitAlertUpdate(alert);
    return alert;
  },
  async assign(id: string, driverId: string) {
    const alert = await alertsRepo.assign(id, driverId);
    realtime.emitAlertUpdate(alert);
    return alert;
  },
  async resolveFull(binId: string) {
    await alertsRepo.resolveByBinType(binId, 'FULL');
  },
};