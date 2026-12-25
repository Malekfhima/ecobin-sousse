import type { ClientSession } from 'mongodb';
import { getDb, toObjectId } from '../../db/mongo.js';
import type { Role } from '../../types/index.js';

const users = () => getDb().collection('users');

export interface PublicUser {
  id: string;
  email: string;
  role: Role;
  name: string;
}

function toApi(doc: any): PublicUser | null {
  if (!doc) return null;
  return { id: doc._id.toString(), email: doc.email, role: doc.role, name: doc.name };
}

export const authRepo = {
  toApi,
  async hasAdmin() {
    return (await users().countDocuments({ role: 'admin' }, { limit: 1 })) > 0;
  },
  async findByEmail(email: string) {
    return users().findOne({ email });
  },
  async findRawById(id: string) {
    const _id = toObjectId(id);
    return _id ? users().findOne({ _id }) : null;
  },
  async findById(id: string) {
    return toApi(await this.findRawById(id));
  },
  async findByIds(ids: string[]) {
    const _ids = ids.map(toObjectId).filter((x) => x !== null);
    const docs = await users().find({ _id: { $in: _ids } }).toArray();
    return new Map(docs.map((d) => [d._id.toString(), toApi(d)!]));
  },
  async list() {
    const docs = await users().find({}, { projection: { password_hash: 0 } }).sort({ _id: 1 }).toArray();
    return docs.map(toApi);
  },
  async create(data: { email: string; passwordHash: string; role: Role; name: string }, session?: ClientSession) {
    const doc = {
      email: data.email,
      password_hash: data.passwordHash,
      role: data.role,
      name: data.name,
      created_at: new Date(),
    };
    const res = await users().insertOne(doc, { session });
    return toApi({ _id: res.insertedId, ...doc })!;
  },
  async update(id: string, set: { name?: string; email?: string; password_hash?: string }, session?: ClientSession) {
    const _id = toObjectId(id);
    if (_id && Object.keys(set).length) await users().updateOne({ _id }, { $set: set }, { session });
  },
  /** Nouveau mot de passe ; toutes les sessions ouvertes deviennent invalides. */
  async resetPassword(id: string, passwordHash: string) {
    const _id = toObjectId(id);
    if (_id) await users().updateOne({ _id }, { $set: { password_hash: passwordHash }, $inc: { session_version: 1 } });
  },
  async remove(id: string, session?: ClientSession) {
    const _id = toObjectId(id);
    if (_id) await users().deleteOne({ _id }, { session });
  },
};
