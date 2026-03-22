import { NextResponse } from "next/server";

import { getDatabase } from "@/lib/mongodb";
import type { InterviewResult } from "@/lib/types";

const COLLECTION_NAME = "interview_history";

export async function GET(request: Request) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json({ history: [], source: "local" });
  }

  try {
    const db = await getDatabase();

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      const record = await db.collection<InterviewResult>(COLLECTION_NAME).findOne({ id }, { projection: { _id: 0 } });
      return NextResponse.json({ interview: record ?? null, source: "mongodb" });
    }

    const history = await db
      .collection<InterviewResult>(COLLECTION_NAME)
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    return NextResponse.json({ history, source: "mongodb" });
  } catch {
    return NextResponse.json({ history: [], source: "local" });
  }
}

export async function POST(request: Request) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json({ saved: false, source: "local" });
  }

  try {
    const payload = (await request.json()) as InterviewResult;

    if (!payload?.id || !payload?.config?.role || !Array.isArray(payload.scores)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const db = await getDatabase();
    await db.collection<InterviewResult>(COLLECTION_NAME).insertOne(payload);

    return NextResponse.json({ saved: true, source: "mongodb" });
  } catch {
    return NextResponse.json({ saved: false, source: "local" });
  }
}