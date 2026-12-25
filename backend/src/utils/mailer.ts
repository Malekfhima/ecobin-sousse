import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      // Le mot de passe SMTP ne part jamais en clair.
      requireTLS: Boolean(env.SMTP_USER),
      ...(env.SMTP_USER && { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    })
  : null;

export const mailer = {
  /** Sans serveur SMTP, les e-mails s'affichent dans le terminal, en developpement seulement. */
  available: () => Boolean(transport) || env.NODE_ENV !== 'production',
  async send(mail: { to: string; subject: string; text: string; html?: string }) {
    if (transport) {
      await transport.sendMail({ from: env.MAIL_FROM || env.SMTP_USER, ...mail });
    } else if (env.NODE_ENV !== 'production') {
      logger.warn(`SMTP non configure, e-mail non envoye :\nA : ${mail.to}\n${mail.subject}\n\n${mail.text}`);
    } else {
      throw new Error('SMTP non configure');
    }
  },
};
