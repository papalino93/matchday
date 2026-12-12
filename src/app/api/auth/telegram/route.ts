import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { currentUser, SITE_URL, startSession, verifyTelegram, type DbUser } from "@/lib/server/auth";

/** Ritorno dal widget "Accedi con Telegram" (data-auth-url). */
export async function GET(req: Request) {
  const back = (q: string) => NextResponse.redirect(`${SITE_URL}/account?${q}`, 303);
  const tg = verifyTelegram(new URL(req.url).searchParams);
  if (!tg) return back("err=telegram");

  const name = [tg.first_name, tg.last_name].filter(Boolean).join(" ") || tg.username || "Tifoso";
  const db = sql();
  const me = await currentUser();
  const [owner] = (await db`select * from users where telegram_id = ${tg.id}`) as DbUser[];

  if (me) {
    // collega Telegram all'account già aperto
    if (owner && owner.id !== me.id) return back("err=telegram-linked");
    await db`update users set telegram_id = ${tg.id}, telegram_username = ${tg.username ?? null},
      photo_url = coalesce(${tg.photo_url ?? null}, photo_url), name = coalesce(name, ${name}), last_seen_at = now()
      where id = ${me.id}`;
    return back("ok=telegram-linked");
  }

  let userId = owner?.id;
  if (owner) {
    await db`update users set telegram_username = ${tg.username ?? null}, photo_url = ${tg.photo_url ?? null}, last_seen_at = now() where id = ${owner.id}`;
  } else {
    const [u] = (await db`insert into users (telegram_id, telegram_username, name, photo_url)
      values (${tg.id}, ${tg.username ?? null}, ${name}, ${tg.photo_url ?? null}) returning id`) as { id: string }[];
    userId = u.id;
  }
  await startSession(userId!);
  return back(owner ? "ok=login" : "ok=welcome");
}
