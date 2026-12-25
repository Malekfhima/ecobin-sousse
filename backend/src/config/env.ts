import 'dotenv/config';
import { z } from 'zod';

// z.coerce.boolean() transforme la chaine "false" en true : on lit la valeur explicitement.
const booleanString = z
  .enum(['true', 'false', '1', '0'])
  .default('false')
  .transform((v) => v === 'true' || v === '1');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().min(1).default('smartwaste'),
  MQTT_URL: z.string().default('mqtt://localhost:1883'),
  MQTT_USERNAME: z.string().optional(),
  MQTT_PASSWORD: z.string().optional(),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('7d'),
  /** Envoi des codes de mot de passe oublie. Port 465 : TLS direct, sinon STARTTLS. */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  OSRM_URL: z.string().optional(),
  /** Service Python d'analyse ; vide pour le desactiver. */
  AI_SERVICE_URL: z.string().default('http://localhost:8100').transform((v) => v.replace(/\/+$/, '')),
  /** 0 : pas d'analyse automatique. */
  AI_REFRESH_MINUTES: z.coerce.number().min(0).default(15),
  DEPOT_LAT: z.coerce.number().default(35.8256),
  DEPOT_LNG: z.coerce.number().default(10.6369),
  FULL_THRESHOLD: z.coerce.number().default(80),
  FIRE_TEMP_THRESHOLD: z.coerce.number().default(60),
  FIRE_DELTA_THRESHOLD: z.coerce.number().default(3),
  LOW_BATTERY_THRESHOLD: z.coerce.number().default(3.6),
  TOTAL_HEIGHT_CM: z.coerce.number().default(100),
  DEAD_ZONE_CM: z.coerce.number().default(5),
  AVG_SPEED_KMH: z.coerce.number().default(30),
  FUEL_CONSUMPTION_L_PER_100KM: z.coerce.number().default(12),
  CREATE_UNKNOWN_BINS: booleanString,
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().default(5),
  MEASUREMENTS_TTL_SECONDS: z.coerce.number().default(0),
});

export const env = schema.parse(process.env);

export const corsOrigins = env.CORS_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);