import { z } from 'zod';

export const binSchema = z.object({
  id: z.string().min(1),
  address: z.string().min(1),
  district: z.string().min(1),
  capacity_l: z.number().int().positive(),
  waste_type: z.string().min(1),
  height_cm: z.number().int().positive(),
  dead_zone_cm: z.number().int().nonnegative(),
  lat: z.number(),
  lng: z.number(),
});

export const binUpdateSchema = binSchema.partial().omit({ id: true });

export const binQuerySchema = z.object({
  status: z.string().optional(),
  district: z.string().optional(),
  low_battery: z.string().optional(),
  page: z.coerce.number().default(1),
  limit: z.coerce.number().default(50),
});