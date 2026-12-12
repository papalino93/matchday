import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { clientIp, currentUser, isJson, newToken, rateLimit, sha256, SITE_URL } from "@/lib/server/auth";
import { emailConfigured, loginEmail, sendEmail } from "@/lib/server/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Invia il link di accesso via email. */
export async function POST(req: Request) {
  if (!isJson(req)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!emailConfigured()) return NextResponse.json({ error: "email_unavailable" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 200) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const okIp = await rateLimit(`email-ip:${clientIp(req)}`, 10, 3600);
  const okMail = await rateLimit(`email-to:${sha256(email)}`, 4, 3600);
  if (!okIp || !okMail) return NextResponse.json({ error: "too_many" }, { status: 429 });

  const me = await currentUser();
  if (me && me.email && me.email !== email)
    return NextResponse.json({ error: "already_has_email" }, { status: 409 });

  const token = newToken();
  await sql()`insert into login_tokens (token_hash, email, link_user_id, expires_at)
    values (${sha256(token)}, ${email}, ${me?.id ?? null}, now() + interval '15 minutes')`;
  const { subject, html, text } = loginEmail(`${SITE_URL}/accedi?t=${token}`);
  try {
    await sendEmail(email, subject, html, text);
  } catch (e) {
    console.error("invio email fallito:", (e as Error).message);
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
