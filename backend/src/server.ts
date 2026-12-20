import http from 'node:http';
import app from './app.js';
import { realtime } from './realtime/index.js';
import { startMqtt } from './mqtt/client.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { connectMongo, closeMongo } from './db/mongo.js';

async function main() {
  await connectMongo();
  const server = http.createServer(app);
  realtime.init(server);
  startMqtt();
  server.listen(env.PORT, () => {
    logger.info(`Backend listening on port ${env.PORT}`);
  });
  const shutdown = async () => {
    await closeMongo();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error(e); process.exit(1); });