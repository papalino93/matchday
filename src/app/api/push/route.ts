import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { currentUser, isJson } from "@/lib/server/auth";

type Sub = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };

/** Registra il dispositivo per le notifiche push. */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const s = (await req.json().catch(() => ({}))) as Sub;
  const { endpoint } = s;
  const p256dh = s.keys?.p256dh;
  const auth = s.keys?.auth;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 1000 || typeof p256dh !== "string" || typeof auth !== "string")
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  await sql()`insert into push_subscriptions (endpoint, user_id, p256dh, auth) values (${endpoint}, ${u.id}, ${p256dh}, ${auth})
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`;
  return NextResponse.json({ ok: true });
}

/** Rimuove il dispositivo. */
export async function DELETE(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { endpoint } = (await req.json().catch(() => ({}))) as { endpoint?: unknown };
  if (typeof endpoint === "string") await sql()`delete from push_subscriptions where endpoint = ${endpoint} and user_id = ${u.id}`;
  else await sql()`delete from push_subscriptions where user_id = ${u.id}`;
  return NextResponse.json({ ok: true });
}
