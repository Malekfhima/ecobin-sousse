import mqtt from 'mqtt';
import { env } from '../src/config/env.js';

const args = process.argv.slice(2);
const fireTarget = args.includes('--fire') ? args[args.indexOf('--fire') + 1] : null;

const client = mqtt.connect(env.MQTT_URL, { username: env.MQTT_USERNAME, password: env.MQTT_PASSWORD });

const bins = Array.from({ length: 25 }, (_, i) => `BIN-${String(i + 1).padStart(3, '0')}`);
const state: Record<string, number> = {};
for (const b of bins) state[b] = 20 + Math.random() * 40;

client.on('connect', () => {
  console.log('Simulator connected');
  setInterval(() => {
    for (const bin of bins) {
      if (bin === fireTarget) {
        // fire scenario
        const payload = {
          bin_id: bin,
          timestamp: new Date().toISOString(),
          fill_pct: 90,
          distance_cm: 10,
          temp_c: 75,
          temp_delta_per_min: 5,
          battery_v: 3.9,
          gps: { lat: 35.821, lng: 10.651 },
          status: 'FIRE',
        };
        client.publish(`waste/bins/${bin}/telemetry`, JSON.stringify(payload), { qos: 1 });
        client.publish(`waste/bins/${bin}/alert/fire`, JSON.stringify({ bin_id: bin, timestamp: payload.timestamp }), { qos: 1 });
        continue;
      }
      // normal drift
      state[bin] = Math.min(100, state[bin] + Math.random() * 3);
      if (Math.random() < 0.05) state[bin] = Math.max(0, state[bin] - 60); // collection
      const fill = state[bin];
      const H = env.TOTAL_HEIGHT_CM; const dmin = env.DEAD_ZONE_CM;
      const dist = H - (fill / 100) * (H - dmin);
      const payload = {
        bin_id: bin,
        timestamp: new Date().toISOString(),
        fill_pct: fill,
        distance_cm: Number(dist.toFixed(1)),
        temp_c: 20 + Math.random() * 10,
        temp_delta_per_min: Math.random() * 0.5,
        battery_v: 3.5 + Math.random() * 0.6,
        gps: { lat: 35.82 + Math.random() * 0.02, lng: 10.63 + Math.random() * 0.02 },
        status: fill >= 80 ? 'CRITICAL' : fill >= 50 ? 'WARNING' : 'OK',
      };
      client.publish(`waste/bins/${bin}/telemetry`, JSON.stringify(payload), { qos: 1 });
    }
  }, 5000);
});