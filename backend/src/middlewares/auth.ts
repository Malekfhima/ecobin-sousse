import type { Request, Response, NextFunction } from 'express';
import { verifySession } from '../modules/auth/session.js';
import type { JwtPayload } from '../types/index.js';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentification requise.' } });
  }
  try {
    req.user = await verifySession(header.slice(7));
    next();
  } catch (e) {
    next(e);
  }
}
