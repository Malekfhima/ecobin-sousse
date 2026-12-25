import { z } from 'zod';

const status = z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']);

export const alertQuerySchema = z.object({
  status: status.optional(),
  bin_id: z.string().optional(),
});

export const alertUpdateSchema = z.object({ body: z.object({ status }) });

export const alertAssignSchema = z.object({
  body: z.object({ driver_id: z.string().min(1, 'Choisissez un chauffeur.') }),
});
