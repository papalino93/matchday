import { NextResponse } from "next/server";
import { endSession, isJson } from "@/lib/server/auth";

export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  await endSession();
  return NextResponse.json({ ok: true });
}
