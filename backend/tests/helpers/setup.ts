import { afterAll } from 'vitest';
import { TEST_DB, TEST_URI } from './mongo.js';

// A definir avant d'importer l'application, qui lit la configuration au chargement.
Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  MONGODB_URI: TEST_URI,
  MONGODB_DB: TEST_DB,
  JWT_SECRET: 'test_secret_at_least_32_chars_long',
  SMTP_HOST: '', // aucun vrai e-mail pendant les tests
  OSRM_URL: '', // les tests ne dependent d'aucun service externe
  AI_SERVICE_URL: 'http://ia.test',
  FULL_THRESHOLD: '80',
  UPLOAD_DIR: '/tmp/ecobin-test/uploads',
});

const { connectMongo, closeMongo } = await import('../../src/db/mongo.js');
await connectMongo();
afterAll(closeMongo);
