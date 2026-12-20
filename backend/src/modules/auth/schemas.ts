import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1),
    role: z.enum(['citizen', 'admin', 'driver']).default('citizen'),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    current_password: z.string().min(1),
    new_password: z.string().min(6),
  }),
});

export const adminCreateUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1),
    role: z.enum(['citizen', 'driver', 'admin']).default('citizen'),
  }),
});

export const adminSetPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(6),
  }),
});