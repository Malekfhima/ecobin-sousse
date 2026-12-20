import { z } from 'zod';

export const alertUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']).optional(),
  }),
});

export const alertAssignSchema = z.object({
  body: z.object({
    driver_id: z.string().min(1),
  }),
});