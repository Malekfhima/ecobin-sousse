import { connectMongo, closeMongo } from './mongo.js';
import { ensureIndexes } from './indexes.js';
import { logger } from '../utils/logger.js';

async function main() {
  const db = await connectMongo();
  await ensureIndexes(db);
  logger.info('Database initialized');
  await closeMongo();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});