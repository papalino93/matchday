import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/server/db";
import { sha256, SITE_URL } from "@/lib/server/auth";

type Update = {
  message?: {
    text?: string;
    chat: { id: number; type: string };
    from?: { id: number; first_name?: string; last_name?: string; username?: string; is_bot?: boolean };
  };
};

async function reply(chatId: number, text: string, button?: { text: string; url: string }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(button ? { reply_markup: { inline_keyboard: [[button]] } } : {}),
    }),
  }).catch(() => {});
}

function validSecret(req: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const got = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!expected || got.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

/** Messaggi in arrivo al bot @matchday_it_bot (impostato con setWebhook e un segreto). */
export async function POST(req: Request) {
  if (!validSecret(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const update = (await req.json().catch(() => ({}))) as Update;
  const msg = update.message;
  if (!msg?.from || msg.from.is_bot || msg.chat.type !== "private") return NextResponse.json({ ok: true });
  const text = (msg.text ?? "").trim();
  const start = /^\/start(?:\s+([A-Za-z0-9_-]{8,64}))?$/.exec(text);

  if (start?.[1]) {
    const name = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || msg.from.username || "Tifoso";
    const rows = (await sql()`update bot_logins set telegram_id = ${msg.from.id}, telegram_username = ${msg.from.username ?? null}, name = ${name}
      where token_hash = ${sha256(start[1])} and used_at is null and expires_at > now() and telegram_id is null
      returning token_hash`) as unknown[];
    if (rows.length)
      await reply(msg.chat.id, `✅ <b>Accesso confermato!</b>\nTorna su matchday: la pagina si aggiorna da sola.\n\nDa ora ti scriverò qui i promemoria dei tuoi eventi.`);
    else
      await reply(msg.chat.id, "Questo link di accesso è scaduto o è già stato usato. Torna su matchday e tocca di nuovo «Accedi con Telegram».", {
        text: "Apri matchday",
        url: `${SITE_URL}/account`,
      });
    return NextResponse.json({ ok: true });
  }

  if (text.startsWith("/start") || text.startsWith("/help")) {
    await reply(
      msg.chat.id,
      "👋 Ciao! Sono il bot di <b>matchday</b>, la tua agenda sportiva.\nAccedi al sito con Telegram e qui riceverai i promemoria prima degli eventi che segui.",
      { text: "Apri matchday", url: `${SITE_URL}/account` },
    );
    return NextResponse.json({ ok: true });
  }
  if (text.startsWith("/stop")) {
    await sql()`update users set telegram_notify = false where telegram_id = ${msg.from.id}`;
    await reply(msg.chat.id, "🔕 Promemoria su Telegram disattivati. Puoi riattivarli dalla pagina Account di matchday.");
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: true });
}
