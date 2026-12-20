process.env.MONGODB_URI = 'mongodb://127.0.0.1:27018/smartwaste_test?replicaSet=rs0&directConnection=true';
process.env.MONGODB_DB = 'smartwaste_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_at_least_32_chars_long';
process.env.NODE_ENV = 'test';

import { spawnSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';

// Ensure a replica-set mongod is running on 27018
function ensureMongo() {
  const { MongoClient } = require('mongodb');
  try {
    const c = new MongoClient(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 1500 });
    // sync check via execSync mongosh ping
    execSync('mongosh "mongodb://127.0.0.1:27018" --quiet --eval "db.runCommand({ping:1})"', { stdio: 'ignore', timeout: 3000 });
    return;
  } catch {
    // start
  }
  const dbpath = '/tmp/mongors/db';
  if (!existsSync(dbpath)) mkdirSync(dbpath, { recursive: true });
  spawnSync('mongod', ['--dbpath', dbpath, '--port', '27018', '--replSet', 'rs0', '--bind_ip', '127.0.0.1', '--fork', '--logpath', '/tmp/mongors/mongod.log'], { stdio: 'ignore' });
  // wait
  for (let i = 0; i < 20; i++) {
    try { execSync('mongosh "mongodb://127.0.0.1:27018" --quiet --eval "db.runCommand({ping:1})"', { stdio: 'ignore', timeout: 2000 }); break; } catch { execSync('sleep 0.5'); }
  }
  // initiate rs if needed
  try { execSync('mongosh "mongodb://127.0.0.1:27018" --quiet --eval "try{rs.status().ok}catch(e){rs.initiate({_id:\'rs0\',members:[{_id:0,host:\'127.0.0.1:27018\'}]})}"', { stdio: 'ignore', timeout: 5000 }); } catch {}
  // wait for primary
  for (let i = 0; i < 20; i++) {
    try { execSync('mongosh "mongodb://127.0.0.1:27018" --quiet --eval "rs.status().myState===1"', { stdio: 'ignore', timeout: 2000 }); break; } catch { execSync('sleep 0.5'); }
  }
}
ensureMongo();

// clean
const { MongoClient } = await import('mongodb');
const client = new MongoClient(process.env.MONGODB_URI!);
await client.connect();
const db = client.db(process.env.MONGODB_DB!);
const cols = await db.listCollections().toArray();
for (const c of cols) await db.collection(c.name).drop().catch(() => {});
await client.close();

// seed
spawnSync('npx', ['tsx', 'src/db/seed.ts'], { stdio: 'inherit', env: process.env, cwd: process.cwd() });

// reconnect for app
const mongo = await import('../src/db/mongo.js');
await mongo.connectMongo();
console.log('SETUP CONNECTED', process.env.MONGODB_DB);