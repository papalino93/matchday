import { NextResponse } from "next/server";
import { currentUser, isJson, rateLimit } from "@/lib/server/auth";
import { sendPush, sendTelegram } from "@/lib/server/notify";

/** Notifica di prova su tutti i canali attivi. */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`test:${u.id}`, 5, 600))) return NextResponse.json({ error: "too_many" }, { status: 429 });
  const note = { title: "🔔 Prova riuscita", body: "Le notifiche di matchday funzionano: ti avviseremo prima dei tuoi eventi.", url: "/account" };
  const push = await sendPush(u.id, note, "test");
  let telegram = false;
  if (u.telegram_id && u.telegram_notify) telegram = await sendTelegram(u.telegram_id, note);
  return NextResponse.json({ ok: true, push, telegram });
}
