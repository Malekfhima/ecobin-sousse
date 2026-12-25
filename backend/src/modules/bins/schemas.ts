import { z } from 'zod';

const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);

const binFields = z.object({
  id: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]+$/, 'Identifiant : lettres, chiffres et tirets uniquement.'),
  address: z.string().trim().min(1, 'L’adresse est requise.'),
  district: z.string().trim().min(1),
  capacity_l: z.number().int().positive(),
  waste_type: z.string().trim().min(1),
  height_cm: z.number().int().positive(),
  dead_zone_cm: z.number().int().nonnegative(),
  lat,
  lng,
});

export const binSchema = binFields.refine((b) => b.dead_zone_cm < b.height_cm, {
  message: 'La zone morte doit être inférieure à la hauteur du bac.',
});

export const binUpdateSchema = binFields.omit({ id: true }).partial();

export const binQuerySchema = z.object({
  status: z.enum(['OK', 'WARNING', 'CRITICAL', 'FIRE']).optional(),
  district: z.string().optional(),
  low_battery: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(50),
});

export const nearestQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(50).default(5),
});

export const historyQuerySchema = z.object({
  hours: z.coerce.number().positive().max(24 * 31).default(24),
});
