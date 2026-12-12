import "server-only";

export const emailConfigured = () => Boolean(process.env.BREVO_API_KEY);

/** Invia un'email transazionale con l'API di Brevo. */
export async function sendEmail(to: string, subject: string, html: string, text: string) {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("BREVO_API_KEY non configurata");
  const sender = process.env.BREVO_SENDER_EMAIL;
  if (!sender) throw new Error("BREVO_SENDER_EMAIL non configurata");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: process.env.BREVO_SENDER_NAME || "matchday", email: sender },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      tags: ["matchday-login"],
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}`);
}

export function loginEmail(link: string) {
  const subject = "Il tuo link per accedere a matchday";
  const text = `Ciao!\n\nPer accedere a matchday apri questo link (vale 15 minuti, una sola volta):\n${link}\n\nSe non hai chiesto tu l'accesso, ignora questa email.\n\nmatchday · la tua agenda sportiva`;
  const html = `<!doctype html><html lang="it"><body style="margin:0;background:#070d18;font-family:Arial,Helvetica,sans-serif;color:#e8ecf3">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070d18;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#0f1a2c;border:1px solid #22314d;border-radius:16px;padding:32px">
<tr><td style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#fff">match<span style="color:#d4bc86">day</span></td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.5">Ciao! Tocca il pulsante per entrare nel tuo account. Il link vale <b>15 minuti</b> e funziona una sola volta.</td></tr>
<tr><td style="padding:28px 0"><a href="${link}" style="display:inline-block;background:#79133C;color:#fff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px">Accedi a matchday</a></td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#93a0b8">Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all;color:#d4bc86">${link}</span></td></tr>
<tr><td style="padding-top:20px;font-size:13px;color:#93a0b8">Non hai chiesto tu l'accesso? Ignora questa email: nessuno può entrare senza questo link.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/** Chiamata di sola lettura (statistiche transazionali): non invia nulla e non consuma la quota. */
export async function keepBrevoAlive() {
  const key = process.env.BREVO_API_KEY;
  if (!key) return;
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1", {
      headers: { "api-key": key, accept: "application/json" },
    });
    if (!res.ok) console.error("brevo keepalive:", res.status);
  } catch {
    console.error("brevo keepalive: rete");
  }
}
