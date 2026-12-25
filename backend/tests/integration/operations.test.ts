import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../../src/db/mongo.js';
import { alertsRepo } from '../../src/modules/alerts/repository.js';
import { alertsService } from '../../src/modules/alerts/service.js';
import { handleFire, handleTelemetry } from '../../src/mqtt/handlers.js';
import { ADMIN, clientFor, createCitizen, createDriver, login, resetDb, type Client } from '../helpers/fixtures.js';

let admin: Client;

beforeEach(async () => {
  await resetDb();
  admin = await login(ADMIN);
});

const telemetry = (over: object = {}) =>
  Buffer.from(JSON.stringify({
    bin_id: 'BIN-001', timestamp: new Date().toISOString(), fill_pct: 0, distance_cm: 50,
    temp_c: 25, temp_delta_per_min: 0.1, battery_v: 3.9, gps: { lat: 35.8, lng: 10.6 }, ...over,
  }));

describe('telemetrie et alertes', () => {
  it('utilise la hauteur propre a chaque bac', async () => {
    await getDb().collection('bins').updateOne({ bin_id: 'BIN-001' }, { $set: { height_cm: 205 } });
    await handleTelemetry('t', telemetry({ distance_cm: 45 }));
    const { data } = (await admin.get('/bins/BIN-001')).body;
    expect(data.fill_pct).toBe(80);
    expect(data.status).toBe('CRITICAL');
    expect((await admin.get('/bins/BIN-001/history')).body.data).toHaveLength(1);
  });

  it('pas de doublon d’alerte ouverte', async () => {
    const reading = { fill_pct: 90, temp_c: 70, temp_delta_per_min: 5, battery_v: 3.9 };
    await alertsService.processTelemetry('BIN-002', reading);
    await alertsService.processTelemetry('BIN-002', reading);
    expect(await alertsRepo.list({ bin_id: 'BIN-002' })).toHaveLength(2); // FIRE + FULL
  });

  it('le bac reste en feu jusqu’a la resolution de l’alerte', async () => {
    await handleFire('t', Buffer.from(JSON.stringify({ bin_id: 'BIN-001', timestamp: new Date().toISOString() })));
    await handleTelemetry('t', telemetry());
    const status = async () => (await admin.get('/bins/BIN-001')).body.data.status;
    expect(await status()).toBe('FIRE');
    const [alert] = await alertsRepo.list({ bin_id: 'BIN-001' });
    await admin.patch(`/alerts/${alert.id}`, { status: 'RESOLVED' });
    expect(await status()).toBe('WARNING');
  });

  it('assignation et prise en charge par un chauffeur', async () => {
    const driver = await createDriver(admin);
    const alert = (await alertsService.raise('BIN-003', 'FULL'))!;
    expect((await admin.post(`/alerts/${alert.id}/assign`, { driver_id: 'inconnu' })).status).toBe(404);
    expect((await admin.post(`/alerts/${alert.id}/assign`, { driver_id: driver.id })).status).toBe(200);
    expect((await admin.get('/alerts')).body.data[0].assigned_driver_name).toBe('Chauffeur 1');
    expect((await driver.client.get('/notifications')).body.data[0].type).toBe('ALERT_ASSIGNED');

    const fire = (await alertsService.raise('BIN-003', 'FIRE'))!;
    expect((await driver.client.post(`/alerts/${fire.id}/acknowledge`)).body.data.status).toBe('IN_PROGRESS');
    expect((await (await createCitizen()).get('/alerts')).status).toBe(403);
  });
});

describe('flotte', () => {
  it('cree plusieurs chauffeurs, chacun avec son compte', async () => {
    await createDriver(admin, 1);
    await createDriver(admin, 2);
    const { data } = (await admin.get('/drivers')).body;
    expect(data.map((d: any) => d.email)).toEqual(['driver1@sousse.tn', 'driver2@sousse.tn']);
    expect((await admin.get('/trucks')).body.data[0].driver_name).toBe('Chauffeur 1');
  });

  it('modifie et supprime le chauffeur avec son compte', async () => {
    const { id } = await createDriver(admin);
    await admin.put(`/drivers/${id}`, { email: 'nouveau@sousse.tn', name: 'Nouveau' });
    await login({ email: 'nouveau@sousse.tn', password: 'driver123' });
    expect((await admin.delete(`/drivers/${id}`)).status).toBe(204);
    expect((await clientFor().post('/auth/login', { email: 'nouveau@sousse.tn', password: 'driver123' })).status).toBe(401);
  });

  it('camions : creation, doublon, validation', async () => {
    const truck = { code: 'ben-02', plate: '200 TU 2', capacity_m3: 12 };
    const res = await admin.post('/trucks', truck);
    expect(res.body.data).toMatchObject({ code: 'BEN-02', status: 'Disponible', fuel_pct: 100 });
    expect((await admin.post('/trucks', truck)).status).toBe(409);
    expect((await admin.post('/trucks', { code: 'X' })).status).toBe(400);
  });

  it('un probleme de camion arrive chez l’administrateur uniquement', async () => {
    const { client } = await createDriver(admin);
    await client.post('/drivers/me/truck-issues', { message: 'Fuite' });
    const [issue] = (await admin.get('/notifications')).body.data;
    expect(issue).toMatchObject({ type: 'TRUCK_ISSUE', body: 'Fuite', read: false });
    expect((await client.get('/notifications')).body.data).toHaveLength(0);
    expect((await client.patch(`/notifications/${issue.id}/read`)).status).toBe(404);
    expect((await admin.patch(`/notifications/${issue.id}/read`)).body.data.read).toBe(true);
  });
});
