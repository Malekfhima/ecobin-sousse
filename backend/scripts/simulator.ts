/**
 * Simule les capteurs des bacs enregistres dans l'application.
 *   npm run simulate                  tous les bacs, une mesure toutes les 5 s
 *   npm run simulate -- --fire BIN-003   declenche un incendie sur ce bac
 */
import mqtt from 'mqtt';
import { env } from '../src/config/env.js';

const INTERVAL_MS = 5000;
const API_URL = process.env.API_URL ?? `http://localhost:${env.PORT}`;
const args = process.argv.slice(2);
const fireTarget = args.includes('--fire') ? args[args.indexOf('--fire') + 1] : null;

interface SimulatedBin {
  id: string;
  lat: number;
  lng: number;
  height_cm: number;
  dead_zone_cm: number;
  fill_pct: number;
}

async function fetchBins(): Promise<SimulatedBin[]> {
  const res = await fetch(`${API_URL}/api/v1/bins?limit=1000`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return ((await res.json()) as { data: SimulatedBin[] }).data;
}

function reading(bin: SimulatedBin) {
  const fire = bin.id === fireTarget;
  // On repart de l'etat reel : un bac vide par un chauffeur recommence a zero.
  const fill = Math.min(100, Number(bin.fill_pct ?? 0) + Math.random() * 3);
  const distance = bin.height_cm - (fill / 100) * (bin.height_cm - bin.dead_zone_cm);
  return {
    bin_id: bin.id,
    timestamp: new Date().toISOString(),
    fill_pct: fill,
    distance_cm: Number(distance.toFixed(1)),
    temp_c: fire ? 75 : 20 + Math.random() * 10,
    temp_delta_per_min: fire ? 5 : Math.random() * 0.5,
    battery_v: 3.7 + Math.random() * 0.4,
    gps: { lat: bin.lat, lng: bin.lng },
    simulated: true,
  };
}

async function tick(client: mqtt.MqttClient) {
  const bins = await fetchBins();
  if (bins.length === 0) console.log("Aucun bac enregistre : ajoutez-en depuis l'application web.");
  for (const bin of bins) {
    const payload = reading(bin);
    client.publish(`waste/bins/${bin.id}/telemetry`, JSON.stringify(payload), { qos: 1 });
    if (bin.id === fireTarget) {
      const alert = { bin_id: bin.id, timestamp: payload.timestamp };
      client.publish(`waste/bins/${bin.id}/alert/fire`, JSON.stringify(alert), { qos: 1 });
    }
  }
  if (bins.length) console.log(`${new Date().toLocaleTimeString('fr-FR')} : ${bins.length} mesure(s) envoyee(s)`);
}

const client = mqtt.connect(env.MQTT_URL, { username: env.MQTT_USERNAME, password: env.MQTT_PASSWORD });
client.on('error', (e) => console.error('MQTT :', e.message));
client.once('connect', () => {
  console.log(`Simulateur connecte a ${env.MQTT_URL}`);
  const run = () => tick(client).catch((e) => console.error('Erreur :', e.message));
  run();
  setInterval(run, INTERVAL_MS);
});
