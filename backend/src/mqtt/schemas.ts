import { z } from 'zod';

export const telemetrySchema = z.object({
  bin_id: z.string().min(1),
  timestamp: z.string().datetime(),
  fill_pct: z.number().min(0).max(100),
  distance_cm: z.number().nonnegative(),
  temp_c: z.number(),
  temp_delta_per_min: z.number(),
  battery_v: z.number().nonnegative(),
  gps: z.object({ lat: z.number(), lng: z.number() }),
  status: z.string().optional(),
  /** Facultatif : envoye par le simulateur, pour que l'IA distingue ces mesures des vraies. */
  simulated: z.boolean().optional(),
});

export const fireAlertSchema = z.object({
  bin_id: z.string().min(1),
  timestamp: z.string().datetime(),
});