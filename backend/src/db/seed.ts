import bcrypt from 'bcryptjs';
import { connectMongo, closeMongo } from './mongo.js';
import { ensureIndexes } from './indexes.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

const districts = ['Centre', 'Medina', 'Boujaafar', 'Khezama', 'Sahloul'];

const binsData = [
  { id: 'BIN-001', address: 'Boulevard du 14 Janvier', district: 'Centre', lat: 35.828, lng: 10.640, fill: 28 },
  { id: 'BIN-002', address: 'Avenue Yasser Arafat, Sahloul', district: 'Sahloul', lat: 35.835, lng: 10.620, fill: 67 },
  { id: 'BIN-003', address: 'Av. Habib Bourguiba, Centre', district: 'Centre', lat: 35.825, lng: 10.637, fill: 95 },
  { id: 'BIN-004', address: 'Corniche Boujaafar', district: 'Boujaafar', lat: 35.820, lng: 10.650, fill: 40 },
  { id: 'BIN-005', address: 'Médina Bab Bhar', district: 'Medina', lat: 35.826, lng: 10.639, fill: 55 },
  { id: 'BIN-006', address: 'Khezama Est', district: 'Khezama', lat: 35.830, lng: 10.625, fill: 12 },
  { id: 'BIN-007', address: 'Centre Ville', district: 'Centre', lat: 35.8256, lng: 10.6369, fill: 32 },
  { id: 'BIN-008', address: 'Sahloul 2', district: 'Sahloul', lat: 35.833, lng: 10.618, fill: 45 },
  { id: 'BIN-009', address: 'Boujaafar Plage', district: 'Boujaafar', lat: 35.818, lng: 10.652, fill: 70 },
  { id: 'BIN-010', address: 'Khezama Ouest', district: 'Khezama', lat: 35.829, lng: 10.622, fill: 88 },
  { id: 'BIN-011', address: 'Médina Nord', district: 'Medina', lat: 35.827, lng: 10.641, fill: 20 },
  { id: 'BIN-012', address: 'Centre Commercial', district: 'Centre', lat: 35.824, lng: 10.635, fill: 60 },
  { id: 'BIN-013', address: 'Sahloul Clinique', district: 'Sahloul', lat: 35.836, lng: 10.619, fill: 35 },
  { id: 'BIN-014', address: 'Boujaafar Sud', district: 'Boujaafar', lat: 35.819, lng: 10.648, fill: 91 },
  { id: 'BIN-015', address: 'Khezama Centre', district: 'Khezama', lat: 35.831, lng: 10.624, fill: 50 },
  { id: 'BIN-016', address: 'Médina Sud', district: 'Medina', lat: 35.825, lng: 10.642, fill: 15 },
  { id: 'BIN-017', address: 'Centre Gare', district: 'Centre', lat: 35.823, lng: 10.633, fill: 78 },
  { id: 'BIN-018', address: 'Sahloul Parc', district: 'Sahloul', lat: 35.834, lng: 10.621, fill: 42 },
  { id: 'BIN-019', address: 'Boujaafar Est', district: 'Boujaafar', lat: 35.821, lng: 10.651, fill: 25 },
  { id: 'BIN-020', address: 'Khezama Nord', district: 'Khezama', lat: 35.832, lng: 10.626, fill: 66 },
  { id: 'BIN-021', address: 'Médina Est', district: 'Medina', lat: 35.8265, lng: 10.6405, fill: 38 },
  { id: 'BIN-022', address: 'Centre Hopital', district: 'Centre', lat: 35.822, lng: 10.634, fill: 82 },
  { id: 'BIN-023', address: 'Sahloul Sud', district: 'Sahloul', lat: 35.837, lng: 10.617, fill: 58 },
  { id: 'BIN-024', address: 'Boujaafar Ouest', district: 'Boujaafar', lat: 35.820, lng: 10.649, fill: 29 },
  { id: 'BIN-025', address: 'Khezama Sud', district: 'Khezama', lat: 35.828, lng: 10.623, fill: 73 },
];

async function main() {
  const db = await connectMongo();
  await ensureIndexes(db);

  const adminHash = await bcrypt.hash('admin123', 10);
  await db.collection('users').updateOne({ email: 'admin@sousse.tn' }, { $setOnInsert: { email: 'admin@sousse.tn', password_hash: adminHash, role: 'admin', name: 'Nadia Mansouri', created_at: new Date() } }, { upsert: true });

  const driverHash = await bcrypt.hash('driver123', 10);
  const driverUsers: any[] = [];
  for (let i = 1; i <= 3; i++) {
    const email = `driver${i}@sousse.tn`;
    const res = await db.collection('users').findOneAndUpdate(
      { email },
      { $setOnInsert: { email, password_hash: driverHash, role: 'driver', name: `Chauffeur ${i}`, created_at: new Date() } },
      { upsert: true, returnDocument: 'after' }
    );
    driverUsers.push(res);
  }
  const citizenHash = await bcrypt.hash('citizen123', 10);
  await db.collection('users').updateOne({ email: 'citizen@sousse.tn' }, { $setOnInsert: { email: 'citizen@sousse.tn', password_hash: citizenHash, role: 'citizen', name: 'Karim Ben Ali', created_at: new Date() } }, { upsert: true });

  for (const b of binsData) {
    const status = b.fill >= 80 ? 'CRITICAL' : b.fill >= 50 ? 'WARNING' : 'OK';
    await db.collection('bins').updateOne(
      { bin_id: b.id },
      { $setOnInsert: {
        bin_id: b.id, address: b.address, district: b.district, capacity_l: 660, waste_type: 'Ordures ménagères',
        height_cm: 100, dead_zone_cm: 5, position: { type: 'Point', coordinates: [b.lng, b.lat] },
        fill_pct: b.fill, status, battery_v: 3.9, temp_c: 20 + Math.random() * 15, temp_delta_per_min: 0.1,
        last_seen: new Date(),
      } },
      { upsert: true }
    );
  }

  for (let i = 0; i < 3; i++) {
    const u = driverUsers[i];
    await db.collection('drivers').updateOne(
      { user_id: u._id.toString() },
      { $setOnInsert: { user_id: u._id.toString(), name: `Chauffeur ${i + 1}`, phone: `+216 20 000 00${i + 1}`, license: 'Permis C', truck_id: null, status: 'Disponible' } },
      { upsert: true }
    );
  }

  for (let i = 1; i <= 5; i++) {
    await db.collection('trucks').updateOne(
      { code: `BEN-0${i}` },
      { $setOnInsert: { code: `BEN-0${i}`, plate: `BEN-0${i}`, capacity_m3: 16, fuel_pct: 80, status: 'Disponible', driver_id: null } },
      { upsert: true }
    );
  }

  for (const d of districts) {
    for (const day of ['Lundi', 'Mercredi', 'Vendredi']) {
      const exists = await db.collection('collection_schedule').findOne({ district: d, day_of_week: day });
      if (!exists) {
        await db.collection('collection_schedule').insertOne({ district: d, day_of_week: day, time_of_day: '07:00' });
      }
    }
  }

  logger.info('Seed complete');
  await closeMongo();
}

main().catch((e) => { console.error(e); process.exit(1); });