import { z } from 'zod';

export const emailField = z.string().trim().toLowerCase().email('Adresse e-mail invalide.');
export const passwordField = z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.');
const nameField = z.string().trim().min(1, 'Le nom est requis.');

export const loginSchema = z.object({
  body: z.object({
    email: emailField,
    password: z.string().min(1),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    email: emailField,
    password: passwordField,
    name: nameField,
    role: z.enum(['citizen', 'admin', 'driver']).default('citizen'),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    current_password: z.string().min(1),
    new_password: passwordField,
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({ email: emailField }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    email: emailField,
    code: z.string().trim().regex(/^\d{6}$/, 'Le code contient 6 chiffres.'),
    new_password: passwordField,
  }),
});

export const adminCreateUserSchema = z.object({
  body: z.object({
    email: emailField,
    password: passwordField,
    name: nameField,
    role: z.enum(['citizen', 'driver', 'admin']).default('citizen'),
  }),
});

export const adminSetPasswordSchema = z.object({
  body: z.object({
    password: passwordField,
  }),
});