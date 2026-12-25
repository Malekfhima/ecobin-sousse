import { getDb, toObjectId } from '../../db/mongo.js';
import type { Role } from '../../types/index.js';
import { toIso } from '../../utils/dates.js';

const notifications = () => getDb().collection('notifications');

export interface NewNotification {
  /** Destinataire precis ; sinon diffusion a `role_target`, ou a tout le monde. */
  user_id?: string | null;
  role_target?: Role | null;
  type: string;
  title: string;
  body?: string | null;
}

function toApi(doc: any, userId?: string) {
  if (!doc) return null;
  const readBy: string[] = doc.read_by ?? [];
  return {
    id: doc._id.toString() as string,
    user_id: doc.user_id != null ? String(doc.user_id) : null,
    role_target: (doc.role_target ?? null) as Role | null,
    type: (doc.type ?? null) as string | null,
    title: doc.title as string,
    body: (doc.body ?? null) as string | null,
    read: !!doc.read || (!!userId && readBy.includes(userId)),
    created_at: toIso(doc.created_at),
  };
}

const visibleTo = (userId: string, role: Role) => ({
  $or: [{ user_id: userId }, { user_id: null, role_target: { $in: [null, role] } }],
});

export const notificationsRepo = {
  toApi,
  async listForUser(userId: string, role: Role) {
    const docs = await notifications().find(visibleTo(userId, role) as any).sort({ created_at: -1 }).limit(100).toArray();
    return docs.map((d) => toApi(d, userId)!);
  },
  async create(data: NewNotification) {
    const doc = {
      user_id: data.user_id ?? null,
      role_target: data.role_target ?? null,
      type: data.type,
      title: data.title,
      body: data.body ?? null,
      read_by: [] as string[],
      created_at: new Date(),
    };
    const res = await notifications().insertOne(doc);
    return toApi({ _id: res.insertedId, ...doc })!;
  },
  /** L'etat « lu » est propre a chaque utilisateur, y compris pour les diffusions. */
  async markRead(id: string, userId: string, role: Role) {
    const _id = toObjectId(id);
    if (!_id) return null;
    const doc = await notifications().findOneAndUpdate(
      { _id, ...(visibleTo(userId, role) as any) },
      { $addToSet: { read_by: userId } } as any,
      { returnDocument: 'after' }
    );
    return toApi(doc, userId);
  },
};
