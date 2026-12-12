import { NextResponse } from "next/server";
import { sql, dbConfigured } from "@/lib/server/db";
import { currentUser, endSession, isJson, publicUser } from "@/lib/server/auth";
import { emailConfigured } from "@/lib/server/email";
import { pushConfigured } from "@/lib/server/notify";
import { defaultPrefs, type Prefs } from "@/lib/prefs";

const noStore = { "cache-control": "private, no-store" };

function features() {
  return {
    telegramBot: process.env.TELEGRAM_BOT_USERNAME || null,
    // id numerico del bot (pubblico, è la parte prima dei ":" del token): serve al pulsante di accesso
    telegramBotId: process.env.TELEGRAM_BOT_TOKEN?.split(":")[0] || null,
    email: emailConfigured(),
    pushKey: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null,
  };
}

/** Utente collegato, preferenze salvate e servizi disponibili. */
export async function GET() {
  if (!dbConfigured()) return NextResponse.json({ user: null, features: features() }, { headers: noStore });
  const u = await currentUser();
  if (!u) return NextResponse.json({ user: null, features: features() }, { headers: noStore });
  const [{ count }] = (await sql()`select count(*)::int as count from push_subscriptions where user_id = ${u.id}`) as { count: number }[];
  return NextResponse.json(
    { user: { ...publicUser(u), pushDevices: count }, prefs: u.prefs, prefsUpdatedAt: u.prefs_updated_at, features: features() },
    { headers: noStore },
  );
}

/** Aggiorna preferenze o impostazioni dell'account. */
export async function PATCH(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { prefs?: unknown; updatedAt?: unknown; telegramNotify?: unknown; name?: unknown };
  const db = sql();
  if (body.prefs && typeof body.prefs === "object") {
    const raw = JSON.stringify(body.prefs);
    if (raw.length > 100_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
    const prefs: Prefs = { ...defaultPrefs(), ...(body.prefs as Partial<Prefs>), version: 1 };
    const at = typeof body.updatedAt === "number" && body.updatedAt <= Date.now() + 60000 ? new Date(body.updatedAt) : new Date();
    await db`update users set prefs = ${JSON.stringify(prefs)}::jsonb, prefs_updated_at = ${at.toISOString()} where id = ${u.id}`;
  }
  if (typeof body.telegramNotify === "boolean") await db`update users set telegram_notify = ${body.telegramNotify} where id = ${u.id}`;
  if (typeof body.name === "string" && body.name.trim().length <= 60)
    await db`update users set name = ${body.name.trim() || null} where id = ${u.id}`;
  return NextResponse.json({ ok: true });
}

/** Elimina definitivamente l'account e tutti i suoi dati. */
export async function DELETE(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await sql()`delete from users where id = ${u.id}`;
  await endSession();
  return NextResponse.json({ ok: true });
}
