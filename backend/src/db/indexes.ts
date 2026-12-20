import { Db, CreateCollectionOptions } from 'mongodb';
import { env } from '../config/env.js';

export async function ensureIndexes(db: Db): Promise<void> {
  // users
  await db.collection('users').createIndex({ email: 1 }, { unique: true });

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
  await db.collection('drivers').createIndex({ user_id: 1 }, { unique: true });

  // routes
  await db.collection('routes').createIndex({ driver_id: 1, date: 1 });
  await db.collection('routes').createIndex({ status: 1 });

  // reports
  const reports = db.collection('reports');
  await reports.createIndex({ tracking_number: 1 }, { unique: true });
  await reports.createIndex({ user_id: 1, created_at: -1 });
  await reports.createIndex({ position: '2dsphere' });

  // collection_schedule
  await db.collection('collection_schedule').createIndex({ district: 1 });

  // notifications
  await db.collection('notifications').createIndex({ user_id: 1, read: 1, created_at: -1 });
}