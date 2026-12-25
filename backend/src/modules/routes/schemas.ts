import { z } from 'zod';

export const optimizeSchema = z
  .object({
    driver_id: z.string().min(1).optional(),
    truck_id: z.string().min(1).optional(),
    /** Bacs a collecter ; par defaut tous les bacs pleins ou en feu. */
    bin_ids: z.array(z.string()).min(1, 'Sélectionnez au moins un bac.').max(100).optional(),
    /** true : calcule l'itineraire sans l'enregistrer ni l'envoyer. */
    preview: z.boolean().default(false),
  })
  .refine((b) => b.preview || (b.driver_id && b.truck_id), {
    message: 'Choisissez un chauffeur et un camion.',
  });
