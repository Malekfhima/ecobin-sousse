import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

function normalize(err: any): HttpError {
  if (err instanceof HttpError) return err;
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? `Fichier trop volumineux (max ${env.MAX_UPLOAD_MB} Mo).` : 'Fichier invalide.';
    return new HttpError(400, err.code, message);
  }
  if (err?.code === 11000) return new HttpError(409, 'CONFLICT', 'Cet élément existe déjà.');
  // Erreurs du parseur JSON d'Express (corps mal forme, trop gros...)
  if (err?.expose && err?.status >= 400 && err?.status < 500) {
    return new HttpError(err.status, 'BAD_REQUEST', 'Requête invalide.');
  }
  return new HttpError(500, 'INTERNAL_ERROR', 'Erreur interne du serveur.');
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  const e = normalize(err);
  // Le detail des erreurs internes reste dans les logs, jamais dans la reponse.
  if (e.status >= 500) logger.error({ err, method: req.method, path: req.path }, 'unhandled error');
  res.status(e.status).json({ error: { code: e.code, message: e.message } });
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route inconnue.' } });
}
