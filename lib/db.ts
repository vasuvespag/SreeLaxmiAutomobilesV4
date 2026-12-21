import { MongoClient, Db } from 'mongodb';
const globalForMongo = globalThis as typeof globalThis & { mongoClient?: Promise<MongoClient> };
let localClientPromise: Promise<MongoClient> | undefined;
function getClientPromise() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured');
  if (process.env.NODE_ENV !== 'production' && globalForMongo.mongoClient) return globalForMongo.mongoClient;
  if (!localClientPromise) localClientPromise = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 }).connect();
  if (process.env.NODE_ENV !== 'production') globalForMongo.mongoClient = localClientPromise;
  return localClientPromise;
}
export async function getDb(): Promise<Db> { return (await getClientPromise()).db(process.env.MONGODB_DB || 'sree_laxmi_automobiles'); }
