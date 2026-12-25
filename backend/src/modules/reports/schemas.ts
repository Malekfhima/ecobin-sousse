import { z } from 'zod';

export const reportCreateSchema = z.object({
  body: z.object({
    type: z.enum(['OVERFLOW', 'DAMAGED', 'SMELL', 'OTHER']),
    description: z.string().trim().max(2000).optional(),
    bin_id: z.string().min(1).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
  }),
});

export const reportUpdateSchema = z.object({
  body: z.object({ status: z.enum(['RECEIVED', 'IN_PROGRESS', 'RESOLVED']) }),
});
