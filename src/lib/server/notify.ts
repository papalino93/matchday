import "server-only";
import * as webpush from "web-push";
import { sql } from "./db";
import { SITE_URL } from "./auth";

export type Note = { title: string; body: string; url: string; /** Secondo bottone su Telegram, es. tempi ufficiali. */ link?: { text: string; url: string } };

export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);
export const pushConfigured = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Messaggio Telegram. Restituisce false se l'utente ha bloccato il bot. */
export async function sendTelegram(chatId: string, n: Note): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return true;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: `<b>${esc(n.title)}</b>\n${esc(n.body)}`,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: { inline_keyboard: [[{ text: "Apri in matchday", url: `${SITE_URL}${n.url}` }], ...(n.link ? [[{ text: n.link.text, url: n.link.url }]] : [])] },
    }),
  });
  if (res.status === 403) return false;
  if (!res.ok) console.error("telegram:", res.status);
  return true;
}

let vapidReady = false;
function ensureVapid() {
  if (vapidReady) return;
  webpush.setVapidDetails(SITE_URL, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  vapidReady = true;
}

/** Notifica push a tutti i dispositivi dell'utente; rimuove le iscrizioni scadute. */
export async function sendPush(userId: string, n: Note, tag?: string, onlyEndpoint?: string) {
  if (!pushConfigured()) return 0;
  ensureVapid();
  const subs = (onlyEndpoint
    ? await sql()`select endpoint, p256dh, auth from push_subscriptions where user_id = ${userId} and endpoint = ${onlyEndpoint}`
    : await sql()`select endpoint, p256dh, auth from push_subscriptions where user_id = ${userId}`) as {
    endpoint: string; p256dh: string; auth: string;
  }[];
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: n.title, body: n.body, url: n.url, tag }),
          { TTL: 1800, urgency: "high" },
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sql()`delete from push_subscriptions where endpoint = ${s.endpoint}`;
        else console.error("push:", code);
      }
    }),
  );
  return sent;
}
