import path from 'node:path';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { corsOrigins, env } from './config/env.js';
import { swaggerDocument } from './config/swagger.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import alertsRouter from './modules/alerts/router.js';
import anomaliesRouter from './modules/anomalies/router.js';
import authRouter from './modules/auth/router.js';
import binsRouter from './modules/bins/router.js';
import driversRouter from './modules/drivers/router.js';
import kpisRouter from './modules/kpis/router.js';
import notificationsRouter from './modules/notifications/router.js';
import predictionsRouter from './modules/predictions/router.js';
import reportsRouter from './modules/reports/router.js';
import routesRouter from './modules/routes/router.js';
import scheduleRouter from './modules/schedule/router.js';
import trucksRouter from './modules/trucks/router.js';

const app = express();
const minutes = (n: number) => n * 60 * 1000;
const skip = () => env.NODE_ENV === 'test';
const tooMany = { error: { code: 'TOO_MANY_REQUESTS', message: 'Trop de requêtes, réessayez dans quelques minutes.' } };

// Les photos de /uploads sont affichees par le web, servi depuis une autre origine.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: minutes(15), limit: 2000, message: tooMany, skip }));

app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const api = express.Router();
// Limite plus stricte contre les essais de mots de passe (seuls les echecs comptent).
api.use(
  ['/auth/login', '/auth/register', '/auth/change-password', '/auth/reset-password'],
  rateLimit({ windowMs: minutes(15), limit: 20, skipSuccessfulRequests: true, message: tooMany, skip })
);
// Ici chaque demande compte : elle peut envoyer un e-mail.
api.use('/auth/forgot-password', rateLimit({ windowMs: minutes(15), limit: 10, message: tooMany, skip }));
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
api.use('/predictions', predictionsRouter);
api.use('/anomalies', anomaliesRouter);

app.use('/api/v1', api);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
