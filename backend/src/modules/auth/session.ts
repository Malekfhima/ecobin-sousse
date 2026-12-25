import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { JwtPayload } from '../../types/index.js';
import { HttpError } from '../../utils/errors.js';
import { authRepo } from './repository.js';

const expired = () => new HttpError(401, 'UNAUTHORIZED', 'Session expirée, reconnectez-vous.');

/** Refuse un jeton invalide, un compte supprime, ou une session ouverte avant une reinitialisation. */
export async function verifySession(token: string): Promise<JwtPayload> {
  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as unknown as JwtPayload;
  } catch {
    throw expired();
  }
  const user = await authRepo.findRawById(payload.sub);
  if (!user || (user.session_version ?? 0) !== (payload.v ?? 0)) throw expired();
  return payload;
}
