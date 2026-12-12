import { NextResponse } from "next/server";
import { sql } from "@/lib/server/db";
import { clientIp, currentUser, isJson, newToken, rateLimit, sha256 } from "@/lib/server/auth";
import { emailConfigured, loginEmail, sendEmail } from "@/lib/server/email";
import { codeHash, deviceLabel, newCode } from "@/lib/server/email-login";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Invia via email il codice di accesso di 6 cifre (vale 15 minuti, solo su questo dispositivo). */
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

  // "poll": lo conosce solo questo dispositivo; il codice dell'email vale solo insieme a lui.
  // Niente link: su iPhone le email aprono Safari, non l'app installata.
  const token = newToken();
  const poll = newToken();
  const code = newCode();
  const from = deviceLabel(req.headers.get("user-agent") ?? "").slice(0, 60);
  await sql()`insert into login_tokens (token_hash, email, link_user_id, expires_at, poll_hash, code_hash, requested_from)
    values (${sha256(token)}, ${email}, ${me?.id ?? null}, now() + interval '15 minutes', ${sha256(poll)}, ${codeHash(poll, code)}, ${from})`;
  const { subject, html, text } = loginEmail(code);
  try {
    await sendEmail(email, subject, html, text);
  } catch (e) {
    console.error("invio email fallito:", (e as Error).message);
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, poll });
}
