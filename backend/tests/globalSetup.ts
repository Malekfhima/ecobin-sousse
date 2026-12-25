import { execFileSync } from 'node:child_process';
import { MongoClient } from 'mongodb';
import { TEST_DIR, TEST_PORT, TEST_URI } from './mongo.js';

const ping = async () => {
  const client = new MongoClient(TEST_URI, { serverSelectionTimeoutMS: 1000 });
  try {
    await client.connect();
    return true;
  } catch {
    return false;
  } finally {
    await client.close();
  }
};

/** Demarre le MongoDB de test, et l'arrete a la fin seulement si on l'a demarre. */
export default async function setup() {
  const alreadyRunning = await ping();
  if (!alreadyRunning) {
    execFileSync('bash', ['scripts/start-mongo.sh', String(TEST_PORT), TEST_DIR], { stdio: 'inherit' });
  }
  return async () => {
    if (alreadyRunning) return;
    const client = await new MongoClient(TEST_URI).connect();
    await client.db('admin').command({ shutdown: 1, force: true }).catch(() => {}); // la connexion se coupe
    await client.close();
  };
}
