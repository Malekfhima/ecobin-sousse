import { telemetrySchema, fireAlertSchema } from './schemas.js';
import { binsRepo } from '../modules/bins/repository.js';
import { alertsService } from '../modules/alerts/service.js';
import { withTransaction } from '../db/mongo.js';
import { env } from '../config/env.js';
import { realtime } from '../realtime/index.js';
import { logger } from '../utils/logger.js';
import { getDb } from '../db/mongo.js';

function recalcFill(distance_cm: number): number {
  const H = env.TOTAL_HEIGHT_CM;
  const dmin = env.DEAD_ZONE_CM;
  const fill = ((H - distance_cm) / (H - dmin)) * 100;
  return Math.max(0, Math.min(100, fill));
}

function statusFrom(fill: number, fire: boolean): string {
  if (fire) return 'FIRE';
  if (fill >= env.FULL_THRESHOLD) return 'CRITICAL';
  if (fill >= 50) return 'WARNING';
  return 'OK';
}

export async function handleTelemetry(topic: string, raw: Buffer) {
  let parsed: any;
  try { parsed = JSON.parse(raw.toString()); } catch { logger.warn({ topic }, 'invalid json'); return; }
  const result = telemetrySchema.safeParse(parsed);
  if (!result.success) { logger.warn({ topic, issues: result.error.issues }, 'invalid telemetry'); return; }
  const t = result.data;

  const bin = await binsRepo.getById(t.bin_id);
  if (!bin) {
    if (!env.CREATE_UNKNOWN_BINS) { logger.warn({ bin_id: t.bin_id }, 'unknown bin, ignored'); return; }
    await binsRepo.create({ id: t.bin_id, address: 'Auto', district: 'Centre', capacity_l: 660, waste_type: 'Ordures ménagères', height_cm: env.TOTAL_HEIGHT_CM, dead_zone_cm: env.DEAD_ZONE_CM, lat: t.gps.lat, lng: t.gps.lng });
  }

  const fill = recalcFill(t.distance_cm);
  const isFire = t.temp_c >= env.FIRE_TEMP_THRESHOLD && t.temp_delta_per_min >= env.FIRE_DELTA_THRESHOLD;
  const status = statusFrom(fill, isFire);

  // Insert measurement outside transaction (time series limits), then update bin + alerts in transaction
  await getDb().collection('measurements').insertOne({
    timestamp: new Date(t.timestamp),
    meta: { bin_id: t.bin_id },
    fill_pct: fill,
    distance_cm: t.distance_cm,
    temp_c: t.temp_c,
    temp_delta_per_min: t.temp_delta_per_min,
    battery_v: t.battery_v,
    status,
  });

  await withTransaction(async () => {
    await binsRepo.updateState(t.bin_id, fill, status, t.temp_c, t.temp_delta_per_min, t.battery_v);
    await alertsService.processTelemetry(t.bin_id, { fill_pct: fill, temp_c: t.temp_c, temp_delta_per_min: t.temp_delta_per_min, battery_v: t.battery_v });
  });

  const updatedBin = await binsRepo.getById(t.bin_id);
  realtime.emitBinUpdate({ bin_id: t.bin_id, fill_pct: fill, status, temp_c: t.temp_c, battery_v: t.battery_v, timestamp: t.timestamp, gps: t.gps });
}

export async function handleFire(topic: string, raw: Buffer) {
  let parsed: any;
  try { parsed = JSON.parse(raw.toString()); } catch { logger.warn({ topic }, 'invalid json'); return; }
  const result = fireAlertSchema.safeParse(parsed);
  if (!result.success) { logger.warn({ topic, issues: result.error.issues }, 'invalid fire payload'); return; }
  const t = result.data;
  const bin = await binsRepo.getById(t.bin_id);
  if (!bin) { logger.warn({ bin_id: t.bin_id }, 'unknown bin'); return; }
  const exists = await (await import('../modules/alerts/repository.js')).alertsRepo.openExists(t.bin_id, 'FIRE');
  if (!exists) {
    const alert = await (await import('../modules/alerts/repository.js')).alertsRepo.create(t.bin_id, 'FIRE');
    if (alert) {
      realtime.emitAlertNew(alert);
      realtime.emitFire(alert);
    }
  }
}