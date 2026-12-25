/**
 * Relie une carte simulee dans Wokwi au broker MQTT local : npm run wokwi
 *
 * Wokwi ne voit pas le « localhost » de ce PC. La carte publie donc sur un broker public, sous un
 * prefixe propre au projet, et ce script recopie ses messages vers MQTT_URL.
 * Le broker public est ouvert a tous : pour des essais seulement, jamais pour de vrais bacs.
 */
import mqtt from 'mqtt';
import { env } from '../src/config/env.js';

const PUBLIC_URL = process.env.WOKWI_BROKER ?? 'mqtt://broker.hivemq.com:1883';
/** Identique a PREFIXE dans sketch.ino. */
const PREFIX = process.env.WOKWI_PREFIX ?? 'wk-a3d073bbddd2';
const ALLOWED = /^waste\/bins\/[^/]+\/(telemetry|alert\/fire)$/;

const local = mqtt.connect(env.MQTT_URL, { username: env.MQTT_USERNAME, password: env.MQTT_PASSWORD });
const remote = mqtt.connect(PUBLIC_URL);
local.on('error', (e) => console.error('Broker local :', e.message));
remote.on('error', (e) => console.error('Broker public :', e.message));
local.on('connect', () => console.log('Broker local connecte'));
remote.on('connect', () => {
  console.log(`Broker public connecte, en attente de la carte Wokwi (prefixe ${PREFIX})`);
  remote.subscribe(`${PREFIX}/waste/bins/#`, { qos: 1 }, (e) => e && console.error('Abonnement refuse :', e.message));
});

remote.on('message', (fullTopic, raw, packet) => {
  const topic = fullTopic.slice(PREFIX.length + 1);
  if (packet.retain || !ALLOWED.test(topic)) return;
  let data: unknown;
  try {
    data = JSON.parse(raw.toString());
  } catch {
    data = null;
  }
  if (typeof data !== 'object' || data === null) return console.warn(`${topic} : JSON invalide, ignore`);
  // Toujours etiquete : l'IA ne doit pas prendre ces essais pour de vraies mesures.
  local.publish(topic, JSON.stringify({ ...data, simulated: true }), { qos: 1 });
  console.log(`${new Date().toLocaleTimeString('fr-FR')} ${topic}`);
});
