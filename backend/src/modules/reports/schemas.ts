import { z } from 'zod';

export const reportCreateSchema = z.object({
  body: z.object({
    type: z.enum(['OVERFLOW', 'DAMAGED', 'SMELL', 'OTHER']),
    description: z.string().optional(),
    bin_id: z.string().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
  }),
});

export const reportUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['RECEIVED', 'IN_PROGRESS', 'RESOLVED']).optional(),
  }),
});