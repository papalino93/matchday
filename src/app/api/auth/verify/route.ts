import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { clientIp, isJson, rateLimit, sha256, startSession } from "@/lib/server/auth";
import { codeHash, resolveEmailUser } from "@/lib/server/email-login";

type Row = { email: string; link_user_id: string | null };

/** Conferma l'accesso email: { poll, code } col codice di 6 cifre, sul dispositivo che l'ha chiesto. */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!(await rateLimit(`verify-ip:${clientIp(req)}`, 30, 3600)))
    return NextResponse.json({ error: "too_many" }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { poll?: unknown; code?: unknown };
  const db = sql();

  if (typeof body.poll === "string" && typeof body.code === "string") {
    const poll = body.poll;
    const code = body.code.replace(/\D/g, "");
    if (!poll || poll.length > 100 || code.length !== 6) return NextResponse.json({ error: "wrong_code" }, { status: 400 });
    const [row] = (await db`select email, link_user_id, code_hash, attempts from login_tokens
      where poll_hash = ${sha256(poll)} and claimed_at is null and expires_at > now()`) as (Row & { code_hash: string; attempts: number })[];
    if (!row || row.attempts >= 5) return NextResponse.json({ error: "expired" }, { status: 410 });
    if (row.code_hash !== codeHash(poll, code)) {
      await db`update login_tokens set attempts = attempts + 1 where poll_hash = ${sha256(poll)}`;
      return NextResponse.json({ error: "wrong_code", left: Math.max(0, 4 - row.attempts) }, { status: 400 });
    }
    const [claimed] = (await db`update login_tokens set claimed_at = now(), used_at = coalesce(used_at, now())
      where poll_hash = ${sha256(poll)} and claimed_at is null returning email`) as Row[];
    if (!claimed) return NextResponse.json({ error: "expired" }, { status: 410 });
    const r = await resolveEmailUser(row.email, row.link_user_id);
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: 409 });
    await startSession(r.userId);
    return NextResponse.json({ ok: true, created: !!r.created, linked: !!r.linked });
  }

  return NextResponse.json({ error: "wrong_code" }, { status: 400 });
}
