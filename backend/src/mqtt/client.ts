import mqtt from 'mqtt';
import { env } from '../config/env.js';
import { handleTelemetry, handleFire } from './handlers.js';
import { logger } from '../utils/logger.js';

export function startMqtt() {
  const client = mqtt.connect(env.MQTT_URL, {
    username: env.MQTT_USERNAME,
    password: env.MQTT_PASSWORD,
  });
  client.on('connect', () => {
    logger.info('MQTT connected');
    client.subscribe('waste/bins/+/telemetry', { qos: 1 });
    client.subscribe('waste/bins/+/alert/fire', { qos: 1 });
  });
  client.on('message', (topic, payload) => {
    if (topic.endsWith('/telemetry')) handleTelemetry(topic, payload).catch((e) => logger.error(e));
    else if (topic.endsWith('/alert/fire')) handleFire(topic, payload).catch((e) => logger.error(e));
  });
  client.on('error', (e) => logger.error(e, 'MQTT error'));
  return client;
}