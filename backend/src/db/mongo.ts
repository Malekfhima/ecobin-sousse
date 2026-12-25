import { ClientSession, Db, MongoClient, ObjectId } from 'mongodb';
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
  const session = getClient().startSession();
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

/** ObjectId a partir d'une chaine, ou null si le format est invalide. */
export function toObjectId(id: unknown): ObjectId | null {
  return typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id) ? new ObjectId(id) : null;
}
