import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { getDb } from '../../db/mongo.js';
import type { Role } from '../../types/index.js';
import { badRequest } from '../../utils/errors.js';
import { mailer } from '../../utils/mailer.js';
import { authRepo } from './repository.js';
import { resetEmail } from './resetEmail.js';

/** Les chauffeurs n'ont pas acces a l'e-mail : l'administrateur leur donne un nouveau mot de passe. */
const EMAIL_ROLES: Role[] = ['admin', 'citizen'];
const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const RESEND_MS = 60_000;
const WINDOW_MS = 3600_000;
const MAX_CODES_PER_WINDOW = 5;

const resets = () => getDb().collection('password_resets');

// Un simple hachage de 6 chiffres se retrouve en un instant : la cle du serveur l'empeche.
const hashCode = (userId: string, code: string) =>
  createHmac('sha256', env.JWT_SECRET).update(`reset:${userId}:${code}`).digest('hex');

const findUser = async (email: string) => {
  const user = await authRepo.findByEmail(email);
  return user && EMAIL_ROLES.includes(user.role) ? user : null;
};

export const passwordReset = {
  /** Ne dit jamais a l'appelant si le compte existe. */
  async sendCode(email: string) {
    const user = await findUser(email);
    if (!user) return;
    const user_id = user._id.toString();
    const now = Date.now();
    const previous = await resets().findOne({ user_id });
    if (previous && now - previous.sent_at.getTime() < RESEND_MS) return;
    const sameWindow = previous && now - previous.window_start.getTime() < WINDOW_MS;
    const sends = sameWindow ? previous.sends : 0;
    if (sends >= MAX_CODES_PER_WINDOW) return;

    const code = String(randomInt(1_000_000)).padStart(6, '0');
    await resets().updateOne(
      { user_id },
      {
        $set: {
          code_hash: hashCode(user_id, code),
          attempts: 0,
          sends: sends + 1,
          sent_at: new Date(now),
          window_start: sameWindow ? previous.window_start : new Date(now),
          expires_at: new Date(now + CODE_MINUTES * 60_000),
        },
      },
      { upsert: true }
    );
    try {
      await mailer.send({ to: user.email, ...resetEmail(code, CODE_MINUTES) });
    } catch (e) {
      // Rien n'est parti : l'utilisateur peut redemander un code sans attendre.
      await resets().updateOne({ user_id }, { $set: { sent_at: new Date(0) } });
      throw e;
    }
  },

  /** Verifie le code et le consomme. Renvoie l'identifiant du compte. */
  async useCode(email: string, code: string): Promise<string> {
    const invalid = badRequest('Code incorrect ou expiré.', 'INVALID_CODE');
    const user = await findUser(email);
    if (!user) throw invalid;
    const user_id = user._id.toString();
    // L'essai est compte avant la comparaison, pour que des requetes simultanees ne depassent pas la limite.
    const reset = await resets().findOneAndUpdate(
      { user_id, attempts: { $lt: MAX_ATTEMPTS }, expires_at: { $gt: new Date() } },
      { $inc: { attempts: 1 } }
    );
    const hash = hashCode(user_id, code);
    if (!reset || !timingSafeEqual(Buffer.from(reset.code_hash), Buffer.from(hash))) throw invalid;
    const { deletedCount } = await resets().deleteOne({ user_id, code_hash: hash });
    if (!deletedCount) throw invalid;
    return user_id;
  },
};
