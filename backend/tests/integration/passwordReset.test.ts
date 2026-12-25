import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '../../src/db/mongo.js';
import { mailer } from '../../src/utils/mailer.js';
import { ADMIN, clientFor, createCitizen, createDriver, login, resetDb } from '../helpers/fixtures.js';

const CITIZEN = 'citoyen@sousse.tn';
const send = vi.spyOn(mailer, 'send');
const anonymous = clientFor();
const resets = () => getDb().collection('password_resets');

beforeEach(async () => {
  await resetDb();
  send.mockReset().mockResolvedValue(undefined);
});

async function askCode(email: string) {
  const before = send.mock.calls.length;
  expect((await anonymous.post('/auth/forgot-password', { email })).status).toBe(200);
  await vi.waitFor(() => expect(send.mock.calls.length).toBe(before + 1));
  const mail = send.mock.calls[before][0];
  expect(mail.to).toBe(email);
  const code = mail.text.match(/\b\d{6}\b/)![0];
  expect(mail.html).toContain(`>${code}<`); // meme code dans les deux versions
  return code;
}
const reset = (email: string, code: string, new_password = 'nouveau1') =>
  anonymous.post('/auth/reset-password', { email, code, new_password });
const wrong = (code: string) => (code === '000000' ? '111111' : '000000');

describe('mot de passe oublie', () => {
  it.each([['administrateur', ADMIN.email], ['habitant', CITIZEN]])('%s : code par e-mail, usage unique', async (_, email) => {
    await createCitizen();
    const code = await askCode(email);
    expect((await reset(email, code)).status).toBe(200);
    await login({ email, password: 'nouveau1' });
    expect((await reset(email, code, 'autre123')).body.error.code).toBe('INVALID_CODE');
  });

  it('chauffeur et adresse inconnue : meme reponse, aucun e-mail', async () => {
    await createDriver(await login(ADMIN));
    const replies = [];
    for (const email of ['driver1@sousse.tn', 'inconnu@sousse.tn', ADMIN.email]) {
      const res = await anonymous.post('/auth/forgot-password', { email });
      replies.push([res.status, res.body]);
    }
    expect(replies[0]).toEqual(replies[2]);
    expect(replies[1]).toEqual(replies[2]);
    await vi.waitFor(() => expect(send).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 100));
    expect(send.mock.calls.map(([m]) => m.to)).toEqual([ADMIN.email]);
    expect((await reset('driver1@sousse.tn', '123456')).body.error.code).toBe('INVALID_CODE');
  });

  it('ferme les sessions ouvertes, pour le code comme pour l’administrateur', async () => {
    const citizen = await createCitizen();
    expect((await citizen.get('/auth/me')).status).toBe(200);
    await reset(CITIZEN, await askCode(CITIZEN));
    expect((await citizen.get('/auth/me')).status).toBe(401);

    const admin = await login(ADMIN);
    const driver = await createDriver(admin);
    const user = (await admin.get('/auth/users')).body.data.find((u: any) => u.role === 'driver');
    expect((await admin.put(`/auth/users/${user.id}/password`, { password: 'donne123' })).status).toBe(200);
    expect((await driver.client.get('/auth/me')).status).toBe(401);
    await login({ email: user.email, password: 'donne123' });
    expect((await admin.get('/auth/me')).status).toBe(200);
  });

  it('changer son mot de passe garde la session en cours', async () => {
    const citizen = await createCitizen();
    await citizen.post('/auth/change-password', { current_password: 'citizen123', new_password: 'nouveau1' });
    expect((await citizen.get('/auth/me')).status).toBe(200);
  });

  it('bloque apres 5 essais, meme avec le bon code', async () => {
    const code = await askCode(ADMIN.email);
    await Promise.all(Array.from({ length: 5 }, () => reset(ADMIN.email, wrong(code))));
    expect((await reset(ADMIN.email, code)).status).toBe(400);
    await login(ADMIN);
  });

  it('refuse un code expire ou un mot de passe trop court', async () => {
    const code = await askCode(ADMIN.email);
    expect((await reset(ADMIN.email, code, '123')).status).toBe(400);
    await resets().updateOne({}, { $set: { expires_at: new Date(Date.now() - 1000) } });
    expect((await reset(ADMIN.email, code)).body.error.code).toBe('INVALID_CODE');
  });

  it('limite les envois : un par minute, cinq par heure', async () => {
    for (let n = 1; n <= 5; n++) {
      await askCode(ADMIN.email);
      await anonymous.post('/auth/forgot-password', { email: ADMIN.email });
      await new Promise((r) => setTimeout(r, 50));
      expect(send).toHaveBeenCalledTimes(n);
      await resets().updateOne({}, { $set: { sent_at: new Date(Date.now() - 61_000) } });
    }
    await anonymous.post('/auth/forgot-password', { email: ADMIN.email });
    await new Promise((r) => setTimeout(r, 50));
    expect(send).toHaveBeenCalledTimes(5);
  });

  it('le code n’est jamais enregistre en clair, et un envoi rate peut etre relance', async () => {
    send.mockRejectedValueOnce(new Error('SMTP en panne'));
    await askCode(ADMIN.email);
    await vi.waitFor(async () => expect((await resets().findOne({}))!.sent_at.getTime()).toBe(0));
    const code = await askCode(ADMIN.email);
    expect(JSON.stringify(await resets().findOne({}))).not.toContain(`"${code}"`);
  });
});
