import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { ensureIndexes } from './db/indexes.js';
import { closeMongo, connectMongo } from './db/mongo.js';
import { predictionsService } from './modules/predictions/service.js';
import { startMqtt } from './mqtt/client.js';
import { realtime } from './realtime/index.js';
import { logger } from './utils/logger.js';

async function main() {
  const db = await connectMongo();
  await ensureIndexes(db);

  const server = http.createServer(app);
  realtime.init(server);
  const mqttClient = startMqtt();
  server.on('error', (e) => {
    logger.error(e, `Impossible d'ouvrir le port ${env.PORT}`);
    process.exit(1);
  });
  server.listen(env.PORT, () => logger.info(`Backend listening on port ${env.PORT}`));

  const stopAnalysis = predictionsService.startSchedule();

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    stopAnalysis();
    await realtime.close();
    await mqttClient.endAsync(true).catch(() => {});
    await closeMongo();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => {
  logger.error(e, 'Demarrage impossible');
  process.exit(1);
});
