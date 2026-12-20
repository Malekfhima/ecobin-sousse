import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { binsRepo } from '../src/modules/bins/repository.js';
import { alertsService } from '../src/modules/alerts/service.js';

describe('integration', () => {
  it('health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('login admin', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'admin@sousse.tn', password: 'admin123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('bins nearest', async () => {
    const res = await request(app).get('/api/v1/bins/nearest?lat=35.825&lng=10.636&limit=2');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0].distance_m).toBeDefined();
  });

  it('ids are strings', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@sousse.tn', password: 'admin123' });
    const token = login.body.token;
    const res = await request(app).get('/api/v1/bins').set('Authorization', `Bearer ${token}`);
    expect(typeof res.body.data[0].id).toBe('string');
  });

  it('anti-doublon alerte', async () => {
    await alertsService.processTelemetry('BIN-002', { fill_pct: 90, temp_c: 70, temp_delta_per_min: 5, battery_v: 3.9 });
    const before = (await (await import('../src/modules/alerts/repository.js')).alertsRepo.list({ bin_id: 'BIN-002' })).length;
    await alertsService.processTelemetry('BIN-002', { fill_pct: 90, temp_c: 70, temp_delta_per_min: 5, battery_v: 3.9 });
    const after = (await (await import('../src/modules/alerts/repository.js')).alertsRepo.list({ bin_id: 'BIN-002' })).length;
    expect(after).toBe(before);
  });

  it('optimize route (admin)', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@sousse.tn', password: 'admin123' });
    const token = login.body.token;
    const res = await request(app).post('/api/v1/routes/optimize').set('Authorization', `Bearer ${token}`).send({ driver_id: '1', truck_id: 'BEN-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.stops.length).toBeGreaterThan(0);
  });

  it('collect stop', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@sousse.tn', password: 'admin123' });
    const token = login.body.token;
    const opt = await request(app).post('/api/v1/routes/optimize').set('Authorization', `Bearer ${token}`).send({ driver_id: '1', truck_id: 'BEN-01' });
    const routeId = opt.body.data.id;
    const binId = opt.body.data.stops[0].bin_id;
    const res = await request(app).patch(`/api/v1/routes/${routeId}/stops/${binId}/collect`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});