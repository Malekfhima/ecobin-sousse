import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { swaggerDocument } from './config/swagger.js';

import authRouter from './modules/auth/router.js';
import binsRouter from './modules/bins/router.js';
import alertsRouter from './modules/alerts/router.js';
import routesRouter from './modules/routes/router.js';
import driversRouter from './modules/drivers/router.js';
import trucksRouter from './modules/trucks/router.js';
import reportsRouter from './modules/reports/router.js';
import scheduleRouter from './modules/schedule/router.js';
import notificationsRouter from './modules/notifications/router.js';
import kpisRouter from './modules/kpis/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS.split(','), credentials: true }));
app.use(express.json({ limit: '1mb' }));
/* pino-http disabled */
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

const uploadDir = path.resolve(env.UPLOAD_DIR);
app.use('/uploads', express.static(uploadDir));

app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const api = express.Router();
api.use('/auth', authRouter);
api.use('/bins', binsRouter);
api.use('/alerts', alertsRouter);
api.use('/routes', routesRouter);
api.use('/drivers', driversRouter);
api.use('/trucks', trucksRouter);
api.use('/reports', reportsRouter);
api.use('/schedule', scheduleRouter);
api.use('/notifications', notificationsRouter);
api.use('/kpis', kpisRouter);

app.use('/api/v1', api);
app.use(errorHandler);

export default app;