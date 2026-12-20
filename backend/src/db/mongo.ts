import { MongoClient, Db, ClientSession } from 'mongodb';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectMongo(): Promise<Db> {
  if (db) return db;
  client = new MongoClient(env.MONGODB_URI, { maxPoolSize: 20 });
  await client.connect();
  db = client.db(env.MONGODB_DB);
  logger.info({ db: env.MONGODB_DB }, 'MongoDB connected');
  return db;
}

export function getDb(): Db {
  if (!db) throw new Error('MongoDB not connected');
  return db;
}

export function getClient(): MongoClient {
  if (!client) throw new Error('MongoDB client not connected');
  return client;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    logger.info('MongoDB closed');
  }
}

export async function withTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = client!.startSession();
  try {
    let result: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result!;
  } finally {
    await session.endSession();
  }
}

export function oidIsValid(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}