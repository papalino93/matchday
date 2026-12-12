import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import type { Prefs } from "@/lib/prefs";

export const SESSION_COOKIE = "md_sid";
const SESSION_DAYS = 180;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://matchday-pi-three.vercel.app").replace(/\/$/, "");

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export type DbUser = {
  id: string;
  email: string | null;
  telegram_id: string | null;
  telegram_username: string | null;
  name: string | null;
  photo_url: string | null;
  prefs: Prefs | null;
  prefs_updated_at: string | null;
  telegram_notify: boolean;
  created_at: string;
};

/** Crea una sessione e imposta il cookie httpOnly. */
export async function startSession(userId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000);
  await sql()`insert into sessions (token_hash, user_id, expires_at) values (${sha256(token)}, ${userId}, ${expires.toISOString()})`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function currentUser(): Promise<DbUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const rows = (await sql()`
    select u.* from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now()`) as DbUser[];
  return rows[0] ?? null;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql()`delete from sessions where token_hash = ${sha256(token)}`;
  jar.delete(SESSION_COOKIE);
}

/** Limite semplice a finestra fissa: true se la richiesta è consentita. */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  const rows = (await sql()`
    insert into rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then now() else rate_limits.window_start end
    returning count`) as { count: number }[];
  return (rows[0]?.count ?? 1) <= max;
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
}

/** Le API che modificano dati accettano solo JSON (protezione CSRF). */
export function isJson(req: Request) {
  return (req.headers.get("content-type") ?? "").includes("application/json");
}

/* ---------- Telegram Login Widget ---------- */
export type TelegramAuth = { id: string; first_name?: string; last_name?: string; username?: string; photo_url?: string; auth_date: string; hash: string };

export function verifyTelegram(params: URLSearchParams): TelegramAuth | null {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const hash = params.get("hash");
  if (!botToken || !hash) return null;
  const fields = [...params.entries()].filter(([k]) => k !== "hash").sort(([a], [b]) => a.localeCompare(b));
  const check = fields.map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(check).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;
  const data = Object.fromEntries(fields) as unknown as TelegramAuth;
  return /^\d+$/.test(data.id) ? data : null;
}

/** Dati pubblici dell'utente per il client. */
export function publicUser(u: DbUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    telegram: u.telegram_id ? { username: u.telegram_username, photo: u.photo_url } : null,
    telegramNotify: u.telegram_notify,
    createdAt: u.created_at,
  };
}
