import { NextResponse } from "next/server";
import { currentUser, isJson, rateLimit } from "@/lib/server/auth";
import { sendPush, sendTelegram } from "@/lib/server/notify";

/**
 * Notifica di prova su UN canale: { channel: "telegram" } oppure { channel: "push", endpoint }
 * (solo il dispositivo da cui si prova). Al massimo una prova al minuto per canale.
 */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { channel?: unknown; endpoint?: unknown };
  const channel = body.channel === "push" ? "push" : body.channel === "telegram" ? "telegram" : null;
  if (!channel) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!(await rateLimit(`test-${channel}:${u.id}`, 1, 60)) || !(await rateLimit(`test-h:${u.id}`, 8, 3600)))
    return NextResponse.json({ error: "too_many" }, { status: 429 });
  const note = { title: "🔔 Prova riuscita", body: "Le notifiche di matchday funzionano: ti avviseremo prima dei tuoi eventi.", url: "/account" };
  if (channel === "telegram") {
    const ok = !!(u.telegram_id && u.telegram_notify) && (await sendTelegram(u.telegram_id!, note));
    return NextResponse.json({ ok, sent: ok ? 1 : 0 });
  }
  const endpoint = typeof body.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const sent = await sendPush(u.id, note, "test", endpoint);
  return NextResponse.json({ ok: sent > 0, sent });
}
