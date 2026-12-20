import 'dotenv/config';
import { z } from 'zod';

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
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  OSRM_URL: z.string().optional(),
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
  CREATE_UNKNOWN_BINS: z.coerce.boolean().default(false),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().default(5),
  MEASUREMENTS_TTL_SECONDS: z.coerce.number().default(0),
});

export const env = schema.parse(process.env);