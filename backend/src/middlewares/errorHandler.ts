import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  logger.error(err);
  const status = err?.status || 500;
  res.status(status).json({ error: { code: err?.code || 'INTERNAL_ERROR', message: err?.message || 'Internal server error' } });
}