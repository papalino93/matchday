import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { clientIp, isJson, rateLimit, sha256, startSession, type DbUser } from "@/lib/server/auth";

/** Conferma il link email (POST, così i controlli antivirus delle email non lo "consumano"). */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!(await rateLimit(`verify-ip:${clientIp(req)}`, 30, 3600)))
    return NextResponse.json({ error: "too_many" }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { token?: unknown };
  const token = typeof body.token === "string" ? body.token : "";
  if (!token || token.length > 100) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const db = sql();
  const [row] = (await db`update login_tokens set used_at = now()
    where token_hash = ${sha256(token)} and used_at is null and expires_at > now()
    returning email, link_user_id`) as { email: string; link_user_id: string | null }[];
  if (!row) return NextResponse.json({ error: "expired" }, { status: 410 });

  const [owner] = (await db`select * from users where email = ${row.email}`) as DbUser[];
  if (row.link_user_id) {
    if (owner && owner.id !== row.link_user_id) return NextResponse.json({ error: "email_linked" }, { status: 409 });
    await db`update users set email = ${row.email}, last_seen_at = now() where id = ${row.link_user_id}`;
    await startSession(row.link_user_id);
    return NextResponse.json({ ok: true, linked: true });
  }
  let userId = owner?.id;
  if (!userId) {
    const [u] = (await db`insert into users (email, name) values (${row.email}, ${row.email.split("@")[0]}) returning id`) as { id: string }[];
    userId = u.id;
  } else {
    await db`update users set last_seen_at = now() where id = ${userId}`;
  }
  await startSession(userId);
  return NextResponse.json({ ok: true, created: !owner });
}
