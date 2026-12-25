import { getDb } from '../../db/mongo.js';
import { toIso } from '../../utils/dates.js';

const TIMEZONE = 'Africa/Tunis';
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 3600 * 1000);

async function fillHistory(since: Date, unit: 'hour' | 'day') {
  const rows = await getDb().collection('measurements').aggregate([
    { $match: { timestamp: { $gt: since } } },
    { $group: { _id: { $dateTrunc: { date: '$timestamp', unit, timezone: TIMEZONE } }, avg_fill: { $avg: '$fill_pct' } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  return rows.map((r) => ({ at: toIso(r._id), avg_fill: Math.round(r.avg_fill * 10) / 10 }));
}

export const kpisService = {
  /** Indicateurs sur les `days` derniers jours. Une moyenne sans donnee vaut null, pas 0. */
  async summary(days: number) {
    const db = getDb();
    const since = daysAgo(days);
    const [statusCounts, [routes], [reaction], last24h, last7d] = await Promise.all([
      db.collection('bins').aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).toArray(),
      db.collection('routes').aggregate([
        { $match: { status: 'FINISHED', finished_at: { $gt: since } } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            bins_avoided: { $sum: '$bins_avoided' },
            km_saved: { $sum: '$km_saved' },
            fuel_saved_l: { $sum: '$fuel_saved_l' },
          },
        },
      ]).toArray(),
      db.collection('alerts').aggregate([
        { $match: { type: 'FIRE', acknowledged_at: { $ne: null }, created_at: { $gt: since } } },
        {
          $group: {
            _id: null,
            seconds: { $avg: { $divide: [{ $subtract: ['$acknowledged_at', '$created_at'] }, 1000] } },
          },
        },
      ]).toArray(),
      fillHistory(daysAgo(1), 'hour'),
      fillHistory(daysAgo(7), 'day'),
    ]);

    return {
      days,
      status_counts: statusCounts.map((r) => ({ status: r._id, count: r.count })),
      routes_finished: routes?.count ?? 0,
      bins_avoided: routes?.bins_avoided ?? 0,
      km_saved: routes?.km_saved ?? 0,
      fuel_saved_l: routes?.fuel_saved_l ?? 0,
      avg_fire_reaction_seconds: reaction?.seconds ?? null,
      fill_history_24h: last24h.map((r) => ({ hour: r.at, avg_fill: r.avg_fill })),
      fill_history_7d: last7d.map((r) => ({ day: r.at, avg_fill: r.avg_fill })),
    };
  },
};
