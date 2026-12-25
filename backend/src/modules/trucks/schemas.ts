import { z } from 'zod';

export const truckCreateSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]+$/, 'Code : lettres, chiffres et tirets uniquement.'),
  plate: z.string().trim().min(1, 'L’immatriculation est requise.'),
  capacity_m3: z.number().positive('La capacité doit être positive.'),
  fuel_pct: z.number().min(0).max(100).default(100),
  status: z.enum(['Disponible', 'En tournée', 'Révision']).default('Disponible'),
});

/** Le code sert de reference dans les tournees et chez les chauffeurs : il ne change pas. */
export const truckUpdateSchema = z.object({
  plate: truckCreateSchema.shape.plate.optional(),
  capacity_m3: truckCreateSchema.shape.capacity_m3.optional(),
  fuel_pct: z.number().min(0).max(100).optional(),
  status: z.enum(['Disponible', 'En tournée', 'Révision']).optional(),
});
