import { ObjectId } from 'mongodb';
import { getDb } from '../../db/mongo.js';

export const authRepo = {
  async count() {
    return getDb().collection('users').countDocuments();
  },
  async findByEmail(email: string) {
    return getDb().collection('users').findOne({ email });
  },
  async create(email: string, passwordHash: string, role: string, name: string) {
    const now = new Date();
    const res = await getDb().collection('users').insertOne({
      email, password_hash: passwordHash, role, name, created_at: now,
    });
    return { _id: res.insertedId, email, role, name };
  },
  async updatePassword(id: string, passwordHash: string) {
    if (!ObjectId.isValid(id)) return null;
    await getDb().collection('users').updateOne({ _id: new ObjectId(id) }, { $set: { password_hash: passwordHash } });
    return true;
  },
  async list() {
    const docs = await getDb().collection('users').find({}, { projection: { password_hash: 0 } }).sort({ _id: 1 }).toArray();
    return docs.map((d: any) => ({ id: d._id.toString(), email: d.email, role: d.role, name: d.name }));
  },
  async findRawById(id: string) {
    if (!ObjectId.isValid(id)) return null;
    return getDb().collection('users').findOne({ _id: new ObjectId(id) });
  },
  async findById(id: string) {
    if (!ObjectId.isValid(id)) return null;
    const doc = await getDb().collection('users').findOne({ _id: new ObjectId(id) }, { projection: { password_hash: 0 } });
    if (!doc) return null;
    return { id: doc._id.toString(), email: doc.email, role: doc.role, name: doc.name };
  },
  toApi(doc: any) {
    if (!doc) return null;
    return { id: doc._id ? doc._id.toString() : doc.id, email: doc.email, role: doc.role, name: doc.name };
  },
};