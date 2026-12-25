import type { ZodType, ZodTypeDef } from 'zod';
import { env } from '../config/env.js';
import { getDb } from '../db/mongo.js';
import { alertsRepo } from '../modules/alerts/repository.js';
import { evaluateAlerts } from '../modules/alerts/rules.js';
import { alertsService } from '../modules/alerts/service.js';
import { binsRepo } from '../modules/bins/repository.js';
import { binStatus, fillFromDistance } from '../modules/bins/status.js';
import { realtime } from '../realtime/index.js';
import { logger } from '../utils/logger.js';
import { fireAlertSchema, telemetrySchema } from './schemas.js';

function parse<T>(schema: ZodType<T, ZodTypeDef, unknown>, topic: string, raw: Buffer): T | null {
  let json: unknown;
  try {
    json = JSON.parse(raw.toString());
  } catch {
    logger.warn({ topic }, 'invalid json');
    return null;
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    logger.warn({ topic, issues: result.error.issues }, 'invalid payload');
    return null;
  }
  return result.data;
}

export async function handleTelemetry(topic: string, raw: Buffer) {
  const t = parse(telemetrySchema, topic, raw);
  if (!t) return;

  let bin = await binsRepo.getById(t.bin_id);
  if (!bin && env.CREATE_UNKNOWN_BINS) {
    bin = await binsRepo.create({
      id: t.bin_id, address: 'À compléter', district: 'Centre', capacity_l: 660, waste_type: 'Ordures ménagères',
      height_cm: env.TOTAL_HEIGHT_CM, dead_zone_cm: env.DEAD_ZONE_CM, lat: t.gps.lat, lng: t.gps.lng,
    });
  }
  if (!bin) {
    logger.warn({ bin_id: t.bin_id }, 'unknown bin, ignored');
    return;
  }

  const fill = fillFromDistance(t.distance_cm, bin.height_cm ?? env.TOTAL_HEIGHT_CM, bin.dead_zone_cm ?? env.DEAD_ZONE_CM);
  const reading = { fill_pct: fill, temp_c: t.temp_c, temp_delta_per_min: t.temp_delta_per_min, battery_v: t.battery_v };
  // Un bac reste « en feu » tant que l'alerte n'est pas resolue, meme si la temperature redescend.
  const fire =
    evaluateAlerts(reading, alertsService.thresholds()).includes('FIRE') ||
    (await alertsRepo.openExists(t.bin_id, 'FIRE'));
  const status = binStatus(fill, fire);

  await getDb().collection('measurements').insertOne({
    timestamp: new Date(t.timestamp),
    meta: { bin_id: t.bin_id, ...(t.simulated && { simulated: true }) },
    ...reading,
    distance_cm: t.distance_cm,
    status,
  });
  await binsRepo.updateState(t.bin_id, fill, status, t.temp_c, t.temp_delta_per_min, t.battery_v);
  await alertsService.processTelemetry(t.bin_id, reading);

  realtime.emitBinUpdate(await binsRepo.getById(t.bin_id));
}

export async function handleFire(topic: string, raw: Buffer) {
  const t = parse(fireAlertSchema, topic, raw);
  if (!t) return;
  const bin = await binsRepo.setFire(t.bin_id, true);
  if (!bin) {
    logger.warn({ bin_id: t.bin_id }, 'unknown bin, ignored');
    return;
  }
  await alertsService.raise(t.bin_id, 'FIRE');
  realtime.emitBinUpdate(bin);
}
