import "server-only";
import { MongoClient, ServerApiVersion } from "mongodb";

if (!process.env.DB_URL) {
  throw new Error("Mongo URL not found");
}

const client = new MongoClient(process.env.DB_URL, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function getDB(dbName: any) {
  try {
    await client.connect();
    console.log("---- Connected to DB ----");
    return client.db(dbName);
  } catch (e) {
    console.error(e);
  }
}

export async function getCollection(collectionName: any) {
  const db = await getDB("next_blog_db");
  if (db) return db.collection(collectionName);

  return null;
}
