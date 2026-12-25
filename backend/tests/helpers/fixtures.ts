import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../../src/app.js';
import { ensureIndexes } from '../../src/db/indexes.js';
import { getDb } from '../../src/db/mongo.js';

export const API = '/api/v1';
export const ADMIN = { email: 'admin@sousse.tn', password: 'admin123' };

const BINS = [
  { bin_id: 'BIN-001', address: 'Test 1', district: 'Centre', lat: 35.828, lng: 10.64, fill: 28, status: 'OK' },
  { bin_id: 'BIN-002', address: 'Test 2', district: 'Sahloul', lat: 35.835, lng: 10.62, fill: 67, status: 'WARNING' },
  { bin_id: 'BIN-003', address: 'Test 3', district: 'Centre', lat: 35.825, lng: 10.637, fill: 95, status: 'CRITICAL' },
  { bin_id: 'BIN-004', address: 'Test 4', district: 'Centre', lat: 35.83, lng: 10.63, fill: 85, status: 'CRITICAL' },
];

/** Base vide + un administrateur, quatre bacs et un camion. */
export async function resetDb() {
  const db = getDb();
  await db.dropDatabase();
  await ensureIndexes(db);
  await db.collection('users').insertOne({
    email: ADMIN.email, password_hash: await bcrypt.hash(ADMIN.password, 4), role: 'admin', name: 'Admin Test', created_at: new Date(),
  });
  await db.collection('bins').insertMany(
    BINS.map(({ lat, lng, fill, ...bin }) => ({
      ...bin, capacity_l: 660, waste_type: 'Ordures ménagères', height_cm: 100, dead_zone_cm: 5,
      position: { type: 'Point', coordinates: [lng, lat] },
      fill_pct: fill, battery_v: 3.9, temp_c: 25, temp_delta_per_min: 0.1, last_seen: new Date(),
    }))
  );
  await db.collection('trucks').insertOne({ code: 'BEN-01', plate: '100 TU 1', capacity_m3: 16, fuel_pct: 80, status: 'Disponible' });
}

export type Client = ReturnType<typeof clientFor>;

export function clientFor(token?: string) {
  const send = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (path: string, body?: object) => {
    const req = request(app)[method](API + path);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return body ? req.send(body) : req;
  };
  return { get: send('get'), post: send('post'), put: send('put'), patch: send('patch'), delete: send('delete') };
}

export async function login(credentials: { email: string; password: string }) {
  const res = await clientFor().post('/auth/login', credentials);
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  return clientFor(res.body.token);
}

export async function createDriver(admin: Client, n = 1) {
  const credentials = { email: `driver${n}@sousse.tn`, password: 'driver123' };
  const res = await admin.post('/drivers', { ...credentials, name: `Chauffeur ${n}`, truck_id: 'BEN-01' });
  if (res.status !== 201) throw new Error(JSON.stringify(res.body));
  return { id: res.body.data.id as string, client: await login(credentials) };
}

export async function createCitizen(email = 'citoyen@sousse.tn') {
  const res = await clientFor().post('/auth/register', { email, password: 'citizen123', name: 'Citoyen' });
  return clientFor(res.body.token);
}
