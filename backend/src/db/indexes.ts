import type { Collection, CreateCollectionOptions, CreateIndexesOptions, Db, IndexSpecification } from 'mongodb';
import { env } from '../config/env.js';

/** Cree l'index ; s'il existe deja avec d'autres options, il est recree. */
async function replaceIndex(col: Collection, name: string, spec: IndexSpecification, options: CreateIndexesOptions) {
  try {
    await col.createIndex(spec, { ...options, name });
  } catch (e: any) {
    // 85 = IndexOptionsConflict, 86 = IndexKeySpecsConflict
    if (e?.code !== 85 && e?.code !== 86) throw e;
    await col.dropIndex(name);
    await col.createIndex(spec, { ...options, name });
  }
}

export async function ensureIndexes(db: Db): Promise<void> {
  // users
  await db.collection('users').createIndex({ email: 1 }, { unique: true });

  // codes de mot de passe oublie : effaces 2 h apres le dernier envoi
  await db.collection('password_resets').createIndex({ user_id: 1 }, { unique: true });
  await db.collection('password_resets').createIndex({ expires_at: 1 }, { expireAfterSeconds: 2 * 3600 });

  // bins
  const bins = db.collection('bins');
  await bins.createIndex({ bin_id: 1 }, { unique: true });
  await bins.createIndex({ position: '2dsphere' });
  await bins.createIndex({ district: 1 });
  await bins.createIndex({ status: 1 });

  // measurements time series
  const measExists = (await db.listCollections({ name: 'measurements' }).toArray()).length > 0;
  if (!measExists) {
    const opts: CreateCollectionOptions = {
      timeseries: { timeField: 'timestamp', metaField: 'meta', granularity: 'minutes' },
    };
    if (env.MEASUREMENTS_TTL_SECONDS > 0) {
      opts.expireAfterSeconds = env.MEASUREMENTS_TTL_SECONDS;
    }
    await db.createCollection('measurements', opts);
  }
  await db.collection('measurements').createIndex({ 'meta.bin_id': 1, timestamp: 1 });

  // alerts
  const alerts = db.collection('alerts');
  await alerts.createIndex(
    { bin_id: 1, type: 1 },
    { unique: true, partialFilterExpression: { status: { $in: ['NEW', 'IN_PROGRESS'] } } }
  );
  await alerts.createIndex({ status: 1, created_at: -1 });

  // trucks
  await db.collection('trucks').createIndex({ code: 1 }, { unique: true });

  // drivers
  // Unique seulement quand un compte est lie : plusieurs chauffeurs peuvent ne pas en avoir.
  await replaceIndex(db.collection('drivers'), 'user_id_1', { user_id: 1 }, {
    unique: true,
    partialFilterExpression: { user_id: { $type: 'string' } },
  });

  // routes
  await db.collection('routes').createIndex({ id: 1 }, { unique: true });
  await db.collection('routes').createIndex({ driver_id: 1, date: 1 });
  await db.collection('routes').createIndex({ status: 1 });

  // reports
  const reports = db.collection('reports');
  await reports.createIndex({ tracking_number: 1 }, { unique: true });
  await reports.createIndex({ user_id: 1, created_at: -1 });
  await reports.createIndex({ position: '2dsphere' });

  // predictions et anomalies (IA)
  await db.collection('predictions').createIndex({ bin_id: 1 }, { unique: true });
  await db.collection('model_versions').createIndex({ version: 1 }, { unique: true });
  const anomalies = db.collection('anomalies');
  await anomalies.createIndex({ bin_id: 1, type: 1 }, { unique: true, partialFilterExpression: { status: 'OPEN' } });
  await anomalies.createIndex({ status: 1, detected_at: -1 });
  await anomalies.createIndex({ closed_at: 1 }, { expireAfterSeconds: 180 * 24 * 3600 }); // les ouvertes restent

  // collection_schedule
  await db.collection('collection_schedule').createIndex({ district: 1 });

  // notifications
  await db.collection('notifications').createIndex({ user_id: 1, read: 1, created_at: -1 });
}