import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { clientIp, currentUser, isJson, newToken, rateLimit, sha256, startSession, type DbUser } from "@/lib/server/auth";

/**
 * Accesso tramite il bot: POST {} crea un codice e restituisce il link t.me/<bot>?start=<codice>;
 * POST {token} controlla se l'utente ha già premuto "Avvia" nel bot e, in quel caso, apre la sessione.
 */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const bot = process.env.TELEGRAM_BOT_USERNAME;
  if (!bot) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { token?: unknown };
  const db = sql();

  if (typeof body.token !== "string") {
    if (!(await rateLimit(`botlogin-ip:${clientIp(req)}`, 60, 3600)))
      return NextResponse.json({ error: "too_many" }, { status: 429 });
    const me = await currentUser();
    const token = newToken().slice(0, 32); // il parametro start accetta fino a 64 caratteri [A-Za-z0-9_-]
    await db`insert into bot_logins (token_hash, link_user_id, expires_at)
      values (${sha256(token)}, ${me?.id ?? null}, now() + interval '10 minutes')`;
    return NextResponse.json({ token, url: `https://t.me/${bot}?start=${token}` });
  }

  const token = body.token;
  if (token.length > 64) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const [row] = (await db`select * from bot_logins where token_hash = ${sha256(token)} and used_at is null and expires_at > now()`) as {
    token_hash: string; link_user_id: string | null; telegram_id: string | null; telegram_username: string | null; name: string | null;
  }[];
  if (!row) return NextResponse.json({ status: "expired" });
  if (!row.telegram_id) return NextResponse.json({ status: "waiting" });

  const claimed = (await db`update bot_logins set used_at = now() where token_hash = ${row.token_hash} and used_at is null returning token_hash`) as unknown[];
  if (!claimed.length) return NextResponse.json({ status: "expired" });

  const [owner] = (await db`select * from users where telegram_id = ${row.telegram_id}`) as DbUser[];
  if (row.link_user_id) {
    if (owner && owner.id !== row.link_user_id) return NextResponse.json({ status: "linked_elsewhere" });
    await db`update users set telegram_id = ${row.telegram_id}, telegram_username = ${row.telegram_username},
      name = coalesce(name, ${row.name}), telegram_notify = true where id = ${row.link_user_id}`;
    await startSession(row.link_user_id);
    return NextResponse.json({ status: "ok", result: "telegram-linked" });
  }
  let userId = owner?.id;
  if (owner) {
    await db`update users set telegram_username = ${row.telegram_username}, last_seen_at = now() where id = ${owner.id}`;
  } else {
    const [u] = (await db`insert into users (telegram_id, telegram_username, name)
      values (${row.telegram_id}, ${row.telegram_username}, ${row.name ?? "Tifoso"}) returning id`) as { id: string }[];
    userId = u.id;
  }
  await startSession(userId!);
  return NextResponse.json({ status: "ok", result: owner ? "login" : "welcome" });
}
