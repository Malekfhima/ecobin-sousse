import { getDb } from '../../db/mongo.js';

export const kpisService = {
  async summary() {
    const db = getDb();
    const statusCounts = await db.collection('bins').aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]).toArray();

    const routeAgg = await db.collection('routes').aggregate([
      { $match: { status: 'FINISHED' } },
      { $group: { _id: null, bins_avoided: { $sum: '$bins_avoided' }, km_saved: { $sum: '$km_saved' } } },
    ]).toArray();

    const reactionAgg = await db.collection('alerts').aggregate([
      { $match: { type: 'FIRE', acknowledged_at: { $ne: null } } },
      { $group: { _id: null, avg_reaction_seconds: { $avg: { $divide: [{ $subtract: ['$acknowledged_at', '$created_at'] }, 1000] } } } },
    ]).toArray();

    const fillHistory = await db.collection('measurements').aggregate([
      { $match: { timestamp: { $gt: new Date(Date.now() - 24 * 3600 * 1000) } } },
      { $group: { _id: { $dateTrunc: { date: '$timestamp', unit: 'hour' } }, avg_fill: { $avg: '$fill_pct' } } },
      { $sort: { _id: 1 } },
    ]).toArray();

    return {
      status_counts: statusCounts.map((r: any) => ({ status: r._id, count: r.count })),
      bins_avoided: routeAgg[0]?.bins_avoided ?? 0,
      km_saved: routeAgg[0]?.km_saved ?? 0,
      avg_fire_reaction_seconds: reactionAgg[0]?.avg_reaction_seconds ?? 0,
      fill_history_24h: fillHistory.map((r: any) => ({ hour: r._id, avg_fill: r.avg_fill })),
    };
  },
};