import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

function toApi(doc: any) {
  if (!doc) return null;
  return {
    id: doc._id?.toString(),
    user_id: doc.user_id != null ? String(doc.user_id) : null,
    role_target: doc.role_target ?? null,
    type: doc.type ?? null,
    title: doc.title,
    body: doc.body ?? null,
    read: !!doc.read,
    created_at: doc.created_at instanceof Date ? doc.created_at.toISOString() : doc.created_at,
  };
}

export const notificationsRepo = {
  toApi,
  async listForUser(userId: any) {
    const docs = await getDb().collection('notifications')
      .find({ $or: [{ user_id: String(userId) }, { user_id: null }] })
      .sort({ created_at: -1 }).toArray();
    return docs.map(toApi);
  },
  async create(data: any) {
    const doc = {
      user_id: data.user_id != null ? String(data.user_id) : null,
      role_target: data.role_target ?? null,
      type: data.type ?? null,
      title: data.title,
      body: data.body ?? null,
      read: false,
      created_at: new Date(),
    };
    const res = await getDb().collection('notifications').insertOne(doc);
    return toApi({ _id: res.insertedId, ...doc });
  },
  async markRead(id: string) {
    if (!ObjectId.isValid(id)) return null;
    const doc = await getDb().collection('notifications').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { read: true } },
      { returnDocument: 'after' }
    );
    return toApi(doc);
  },
};