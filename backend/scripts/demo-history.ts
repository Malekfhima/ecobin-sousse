/**
 * Ajoute un historique SIMULE aux bacs deja enregistres, pour essayer l'IA avant d'avoir de vraies mesures.
 *   npm run demo:history               30 jours, une mesure par heure
 *   npm run demo:history -- --days 45
 *   npm run demo:history -- --clear    supprime uniquement les mesures simulees
 *
 * Ces mesures portent `meta.simulated: true` : un modele de production n'apprend jamais dessus.
 */
import { closeMongo, connectMongo } from '../src/db/mongo.js';
import { ensureIndexes } from '../src/db/indexes.js';

const HOUR = 3600_000;
const args = process.argv.slice(2);
const days = args.includes('--days') ? Number(args[args.indexOf('--days') + 1]) : 30;
if (!Number.isInteger(days) || days < 1 || days > 120) throw new Error('--days : entre 1 et 120');

const db = await connectMongo();
await ensureIndexes(db);
const measurements = db.collection('measurements');
const removed = await measurements.deleteMany({ 'meta.simulated': true });
if (removed.deletedCount) console.log(`${removed.deletedCount} ancienne(s) mesure(s) simulee(s) supprimee(s)`);

if (!args.includes('--clear')) {
  const bins = await db.collection('bins').find({}).toArray();
  if (bins.length === 0) console.log("Aucun bac enregistre : ajoutez-en d'abord depuis l'application web.");
  const now = Date.now();
  for (const bin of bins) {
    const height = bin.height_cm ?? 100;
    const range = height - (bin.dead_zone_cm ?? 5);
    const daily = 12 + Math.random() * 33; // points de remplissage par jour
    let fill = Number(bin.fill_pct ?? 0);
    const docs = [];
    // On remonte le temps depuis le niveau actuel, pour que l'historique rejoigne l'etat affiche.
    for (let h = 0; h < days * 24; h++) {
      const at = new Date(now - h * HOUR - 60_000);
      const distance = height - (fill / 100) * range;
      docs.push({
        timestamp: at,
        meta: { bin_id: bin.bin_id, simulated: true },
        fill_pct: Math.round(fill * 10) / 10,
        distance_cm: Math.round(distance * 10) / 10,
        temp_c: Math.round((20 + 6 * Math.sin(((at.getHours() - 9) / 24) * 2 * Math.PI) + Math.random()) * 10) / 10,
        temp_delta_per_min: 0,
        battery_v: Math.round((3.8 + (h / (days * 24)) * 0.3 + Math.random() * 0.01) * 1000) / 1000,
        status: fill >= 80 ? 'CRITICAL' : fill >= 50 ? 'WARNING' : 'OK',
      });
      const hour = at.getHours();
      const peak = [8, 13, 20].reduce((sum, p) => sum + Math.exp(-((hour - p) ** 2) / 4), 0.25);
      fill -= (daily / 24) * (peak / 0.69) * (0.5 + Math.random());
      if (fill < 0) fill = 75 + Math.random() * 20; // juste avant la collecte precedente
    }
    await measurements.insertMany(docs);
  }
  if (bins.length) console.log(`${days} jours simules pour ${bins.length} bac(s). Pour les retirer : npm run demo:history -- --clear`);
}
await closeMongo();
