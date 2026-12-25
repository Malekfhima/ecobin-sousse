import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { ensureIndexes } from '../../src/db/indexes.js';
import { getDb } from '../../src/db/mongo.js';
import { alertsRepo } from '../../src/modules/alerts/repository.js';
import { alertsService } from '../../src/modules/alerts/service.js';
import { ADMIN, API, clientFor, createCitizen, login, resetDb, type Client } from '../helpers/fixtures.js';

let admin: Client;

beforeEach(async () => {
  await resetDb();
  admin = await login(ADMIN);
});

describe('general', () => {
  it('health', async () => {
    const res = await request(app).get('/health');
    expect(res.body.status).toBe('ok');
  });

  it('erreurs au format JSON (404, corps invalide)', async () => {
    expect((await admin.get('/inconnu')).body.error.code).toBe('NOT_FOUND');
    const bad = await request(app).post(`${API}/auth/login`).set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
  });

  it('remplace l’ancien index unique des chauffeurs', async () => {
    const drivers = getDb().collection('drivers');
    await drivers.dropIndexes();
    await drivers.createIndex({ user_id: 1 }, { unique: true });
    await ensureIndexes(getDb());
    const index = (await drivers.indexes()).find((i) => i.name === 'user_id_1');
    expect(index?.partialFilterExpression).toBeDefined();
  });
});

describe('auth', () => {
  it('connexion insensible a la casse de l’e-mail, refus sinon', async () => {
    expect((await clientFor().post('/auth/login', { ...ADMIN, email: ' Admin@Sousse.TN ' })).status).toBe(200);
    expect((await clientFor().post('/auth/login', { ...ADMIN, password: 'faux' })).status).toBe(401);
  });

  it('l’inscription publique ne donne jamais un role privilegie', async () => {
    const body = { email: 'x@y.tn', password: 'secret1', name: 'X' };
    expect((await clientFor().post('/auth/register', { ...body, role: 'admin' })).status).toBe(403);
    expect((await clientFor().post('/auth/register', { ...body, role: 'driver' })).status).toBe(403);
    expect((await clientFor().post('/auth/register', body)).body.user.role).toBe('citizen');
  });

  it('le premier administrateur peut s’inscrire meme si un citoyen existe deja', async () => {
    await createCitizen();
    await getDb().collection('users').deleteMany({ role: 'admin' });
    const res = await clientFor().post('/auth/register', { email: 'a@b.tn', password: 'secret1', name: 'A', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
  });
});

describe('bacs', () => {
  it('liste, proximite et 404', async () => {
    expect(typeof (await admin.get('/bins')).body.data[0].id).toBe('string');
    const near = await clientFor().get('/bins/nearest?lat=35.825&lng=10.636&limit=2');
    expect(near.body.data[0].distance_m).toBeDefined();
    expect((await admin.put('/bins/BIN-999', { address: 'x' })).status).toBe(404);
  });

  it('doublon refuse et suppression des alertes associees', async () => {
    const bin = { id: 'BIN-001', address: 'a', district: 'Centre', capacity_l: 660, waste_type: 'Verre', height_cm: 100, dead_zone_cm: 5, lat: 35.8, lng: 10.6 };
    expect((await admin.post('/bins', bin)).status).toBe(409);
    await alertsService.raise('BIN-001', 'FULL');
    expect((await admin.delete('/bins/BIN-001')).status).toBe(204);
    expect(await alertsRepo.list({ bin_id: 'BIN-001' })).toHaveLength(0);
  });

  it('reserve a l’administrateur', async () => {
    const citizen = await createCitizen();
    expect((await citizen.delete('/bins/BIN-001')).status).toBe(403);
    expect((await clientFor().delete('/bins/BIN-001')).status).toBe(401);
  });
});
