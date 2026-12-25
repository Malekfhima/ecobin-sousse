import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../../src/db/mongo.js';
import { alertsRepo } from '../../src/modules/alerts/repository.js';
import { alertsService } from '../../src/modules/alerts/service.js';
import { ADMIN, createCitizen, createDriver, login, resetDb, type Client } from '../helpers/fixtures.js';

let admin: Client;

beforeEach(async () => {
  await resetDb();
  admin = await login(ADMIN);
});

describe('tournees', () => {
  const send = (driver_id: string, over: object = {}) =>
    admin.post('/routes/optimize', { driver_id, truck_id: 'BEN-01', ...over });

  it('l’apercu n’enregistre rien', async () => {
    const res = await admin.post('/routes/optimize', { preview: true });
    expect(res.status).toBe(200);
    expect(res.body.data.stops.map((s: any) => s.bin_id).sort()).toEqual(['BIN-003', 'BIN-004']);
    expect(res.body.data.path).toHaveLength(4); // depot, 2 bacs, depot
    expect((await admin.get('/routes')).body.data).toHaveLength(0);
  });

  it('place les incendies en tete, meme deja pris en charge', async () => {
    const alert = (await alertsService.raise('BIN-001', 'FIRE'))!;
    await admin.patch(`/alerts/${alert.id}`, { status: 'IN_PROGRESS' });
    const { stops } = (await admin.post('/routes/optimize', { preview: true })).body.data;
    expect(stops[0]).toMatchObject({ bin_id: 'BIN-001', priority: 'P1' });
  });

  it('cycle complet : envoi, demarrage, collecte, fin automatique', async () => {
    const driver = await createDriver(admin);
    const sent = await send(driver.id);
    expect(sent.status).toBe(201);
    const route = (await driver.client.get('/routes/today')).body.data;
    expect(route.id).toBe(sent.body.data.id);

    expect((await driver.client.patch(`/routes/${route.id}/start`)).body.data.status).toBe('IN_PROGRESS');
    expect((await admin.get('/trucks')).body.data[0].status).toBe('En tournée');
    expect((await send(driver.id)).status).toBe(409);

    await alertsService.raise('BIN-003', 'FULL');
    for (const stop of route.stops) await driver.client.patch(`/routes/${route.id}/stops/${stop.bin_id}/collect`);
    const done = (await driver.client.get('/routes/today')).body.data;
    expect(done.status).toBe('FINISHED');
    expect((await admin.get('/bins/BIN-003')).body.data).toMatchObject({ fill_pct: 0, status: 'OK' });
    expect(await alertsRepo.openExists('BIN-003', 'FULL')).toBe(false);
    expect((await admin.get('/trucks')).body.data[0].status).toBe('Disponible');
    expect((await admin.get('/kpis/summary')).body.data).toMatchObject({ routes_finished: 1, bins_avoided: 2 });
  });

  it('un autre utilisateur ne peut pas agir sur la tournee', async () => {
    const [owner, other] = [await createDriver(admin, 1), await createDriver(admin, 2)];
    const { id } = (await send(owner.id)).body.data;
    expect((await other.client.patch(`/routes/${id}/start`)).status).toBe(403);
    expect((await (await createCitizen()).patch(`/routes/${id}/start`)).status).toBe(403);
    expect((await owner.client.patch(`/routes/${id}/stops/BIN-001/collect`)).status).toBe(404);
  });

  it('refuse une tournee vide ou un chauffeur inconnu', async () => {
    expect((await send('inconnu')).status).toBe(404);
    await getDb().collection('bins').updateMany({}, { $set: { fill_pct: 0, status: 'OK' } });
    expect((await admin.post('/routes/optimize', { preview: true })).body.error.code).toBe('NO_ELIGIBLE_BINS');
  });
});

describe('signalements', () => {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const post = (token: Client) => token.post('/reports');

  it('photo, suivi et notification du citoyen', async () => {
    const citizen = await createCitizen();
    const res = await post(citizen).field('type', 'OVERFLOW').field('lat', '35.8').field('lng', '10.6')
      .attach('photo', png, { filename: 'attaque.html', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.photo_url).toMatch(/\.png$/);
    expect(res.body.data.gps_lat).toBe(35.8);

    const [report] = (await admin.get('/reports')).body.data;
    expect(report.author_name).toBe('Citoyen');
    await admin.patch(`/reports/${report.id}`, { status: 'RESOLVED' });
    expect((await citizen.get('/reports/mine')).body.data[0].status).toBe('RESOLVED');
    expect((await citizen.get('/notifications')).body.data[0].type).toBe('REPORT_STATUS');
  });

  it('refuse un fichier qui n’est pas une image', async () => {
    const res = await post(await createCitizen()).field('type', 'OTHER')
      .attach('photo', Buffer.from('x'), { filename: 'x.html', contentType: 'text/html' });
    expect(res.status).toBe(400);
  });
});
