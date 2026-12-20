import { getDb } from '../../db/mongo.js';

export const scheduleRepo = {
  async byDistrict(district?: string) {
    const query: any = {};
    if (district) query.district = district;
    const docs = await getDb().collection('collection_schedule').find(query).sort({ district: 1, day_of_week: 1 }).toArray();
    return docs.map((d: any) => ({
      id: d._id?.toString(),
      district: d.district,
      day_of_week: d.day_of_week,
      time_of_day: d.time_of_day,
    }));
  },
};