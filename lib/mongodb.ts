import { MongoClient } from "mongodb";

declare global {
  var __mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI in environment variables.");
  }

  const clientPromise = global.__mongoClientPromise ?? new MongoClient(uri).connect();

  if (process.env.NODE_ENV !== "production") {
    global.__mongoClientPromise = clientPromise;
  }

  const connectedClient = await clientPromise;
  return connectedClient.db(process.env.MONGODB_DB_NAME || "interview_cracker_bot");
}