import { z } from 'zod';
import { emailField, passwordField } from '../auth/schemas.js';

const fields = z.object({
  name: z.string().trim().min(1, 'Le nom est requis.'),
  phone: z.string().trim().nullish(),
  license: z.string().trim().nullish(),
  /** Code du camion (ex : BEN-01). */
  truck_id: z.string().trim().nullish(),
  status: z.enum(['Disponible', 'En tournée', 'Hors service']).optional(),
});

/** E-mail et mot de passe creent en meme temps le compte de connexion du chauffeur. */
export const driverCreateSchema = fields.extend({ email: emailField, password: passwordField });
export const driverUpdateSchema = fields.partial().extend({ email: emailField.optional() });
export const truckIssueSchema = z.object({ message: z.string().trim().min(1, 'Décrivez le problème.').max(1000) });
