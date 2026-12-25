import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '../../src/db/mongo.js';
import { handleTelemetry } from '../../src/mqtt/handlers.js';
import type { DetectedAnomaly, Prediction } from '../../src/modules/predictions/aiClient.js';
import { ADMIN, createCitizen, createDriver, login, resetDb, type Client } from '../helpers/fixtures.js';

let admin: Client;
beforeEach(async () => {
  await resetDb();
  admin = await login(ADMIN);
});
afterEach(() => vi.unstubAllGlobals());

const prediction = (bin_id: string, over: Partial<Prediction> = {}): Prediction => ({
  bin_id, method: 'trend', reason: null, as_of: new Date().toISOString(), fill_now: 50, fill_6h: 60, fill_12h: 70,
  fill_24h: 90, hours_to_full: 18, recommendation: 'TOMORROW', ...over,
});
const anomaly = (over: Partial<DetectedAnomaly> = {}): DetectedAnomaly => ({
  bin_id: 'BIN-001', type: 'FAST_FILL', severity: 'MEDIUM', message: '+45 points en 1 h.', method: 'rule',
  detected_at: '2026-06-01T10:00:00.000Z', value: 45, ...over,
});

/** Remplace le service Python. */
function stubAi(replies: Record<string, { status?: number; body: unknown }>) {
  const mock = vi.fn(async (url: string) => {
    const { status = 200, body } = replies[new URL(url).pathname];
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}
const analysis = (predictions: Prediction[], anomalies: DetectedAnomaly[] = []) => ({
  body: { generated_at: new Date().toISOString(), model: null, synthetic_allowed: false, predictions, anomalies },
});

describe('predictions', () => {
  it('enregistre la derniere prediction de chaque bac', async () => {
    stubAi({ '/analyze': analysis([prediction('BIN-001'), prediction('BIN-002', { recommendation: 'TODAY' })]) });
    expect((await admin.post('/predictions/fill')).body.data).toHaveLength(2);
    stubAi({ '/analyze': analysis([prediction('BIN-001', { fill_24h: 95 })]) });
    await admin.post('/predictions/fill');

    const { data } = (await admin.get('/predictions')).body;
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ fill_24h: 95, data_source: null });
    expect(data[0]._id).toBeUndefined();
    expect((await admin.get('/predictions/bins/BIN-002')).status).toBe(404);
    expect((await admin.get('/predictions/summary')).body.data).toMatchObject({ bins: 1, predicted: 1, tomorrow: 1, now: 0 });
  });

  it('partage un calcul demande deux fois en meme temps', async () => {
    const mock = stubAi({ '/analyze': analysis([prediction('BIN-001')]) });
    await Promise.all([admin.post('/predictions/fill'), admin.post('/predictions/fill')]);
    expect(mock.mock.calls.length).toBeLessThanOrEqual(2);
    expect(await getDb().collection('predictions').countDocuments()).toBe(1);
  });

  it('service IA arrete : message clair, le reste continue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    const res = await admin.post('/predictions/fill');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_UNAVAILABLE');
    expect((await admin.get('/predictions')).status).toBe(200);
  });

  it('transmet le refus d’entrainement et enregistre la version entrainee', async () => {
    stubAi({ '/train': { status: 422, body: { detail: 'Il faut au moins 14 jours.' } } });
    const refused = await admin.post('/predictions/train', {});
    expect(refused.status).toBe(422);
    expect(refused.body.error.message).toBe('Il faut au moins 14 jours.');

    const info = { version: 'v1', trained_at: new Date().toISOString(), data_source: 'synthetic', rows: 1, bins: 1, days: 1, forecast: {}, anomaly: null };
    stubAi({ '/train': { body: info }, '/analyze': analysis([]) });
    expect((await admin.post('/predictions/train', { source: 'synthetic' })).body.data.data_source).toBe('synthetic');
    expect(await getDb().collection('model_versions').countDocuments({ version: 'v1' })).toBe(1);
    expect((await admin.post('/predictions/train', { source: 'autre' })).status).toBe(400);
  });

  it('reserve a l’administrateur', async () => {
    const { client: driver } = await createDriver(admin);
    const citizen = await createCitizen();
    for (const path of ['/predictions', '/predictions/summary', '/predictions/model', '/anomalies']) {
      expect((await driver.get(path)).status).toBe(403);
      expect((await citizen.get(path)).status).toBe(403);
    }
  });
});

describe('anomalies', () => {
  const analyse = async (...items: DetectedAnomaly[]) => {
    stubAi({ '/analyze': analysis([], items) });
    await admin.post('/predictions/fill');
    return (await admin.get('/anomalies')).body.data;
  };

  it('ni doublon, ni retour d’une anomalie deja ignoree', async () => {
    await analyse(anomaly());
    const [open] = await analyse(anomaly());
    expect(open).toMatchObject({ status: 'OPEN', type: 'FAST_FILL' });
    expect((await admin.patch(`/anomalies/${open.id}`, { status: 'DISMISSED' })).body.data.status).toBe('DISMISSED');
    expect(await analyse(anomaly())).toHaveLength(1);
    // Un nouvel episode, plus tard, est signale.
    expect(await analyse(anomaly({ detected_at: '2026-06-02T10:00:00.000Z' }))).toHaveLength(2);
    expect((await admin.get('/anomalies?status=OPEN')).body.data).toHaveLength(1);
  });

  it('un capteur qui revient ferme son anomalie, pas un evenement ponctuel', async () => {
    await analyse(anomaly({ type: 'SENSOR_OFFLINE' }), anomaly());
    const list = await analyse();
    expect(list.find((a: any) => a.type === 'SENSOR_OFFLINE').status).toBe('RESOLVED');
    expect(list.find((a: any) => a.type === 'FAST_FILL').status).toBe('OPEN');
  });

  it('supprimer un bac supprime ses predictions et anomalies', async () => {
    stubAi({ '/analyze': analysis([prediction('BIN-001')], [anomaly()]) });
    await admin.post('/predictions/fill');
    await admin.delete('/bins/BIN-001');
    expect((await admin.get('/predictions')).body.data).toHaveLength(0);
    expect((await admin.get('/anomalies')).body.data).toHaveLength(0);
  });
});

it('les mesures du simulateur sont etiquetees, pas celles d’un vrai capteur', async () => {
  const payload = {
    bin_id: 'BIN-001', timestamp: new Date().toISOString(), fill_pct: 0, distance_cm: 50, temp_c: 25,
    temp_delta_per_min: 0.1, battery_v: 3.9, gps: { lat: 35.8, lng: 10.6 },
  };
  await handleTelemetry('t', Buffer.from(JSON.stringify(payload)));
  await handleTelemetry('t', Buffer.from(JSON.stringify({ ...payload, simulated: true })));
  const measurements = getDb().collection('measurements');
  expect(await measurements.countDocuments({})).toBe(2);
  expect(await measurements.countDocuments({ 'meta.simulated': true })).toBe(1);
});
