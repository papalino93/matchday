import { NextResponse, connection } from "next/server";
import { sql, dbConfigured } from "@/lib/server/db";
import { keepBrevoAlive } from "@/lib/server/email";
import { sendPush, sendTelegram } from "@/lib/server/notify";
import { eventsInRange } from "@/data/events";
import { competitionOf } from "@/data/competitions";
import { defaultPrefs, matchReason, type Prefs } from "@/lib/prefs";
import { dayKey, hhmm } from "@/lib/time";
import { eventSummary } from "@/lib/events";
import { loadPeople } from "@/lib/people";
import { runLive } from "@/lib/server/live/run";

const romeHour = (t: number) =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23" }).format(t));

/** Motivi che fanno partire un avviso: campanella, squadre e atleti preferiti. */
const NOTIFY = new Set(["reminder", "team", "athlete"]);
/** Ogni quanto viene chiamato l'endpoint: l'avviso parte al giro prima della scadenza, mai in ritardo. */
const CADENCE = 15 * 60000;
const MAX_LEAD = 120 * 60000;

/**
 * Invia i promemoria in scadenza. cron-job.org lo chiama ogni 5 minuti; il lavoro vero avviene ogni 15.
 * Per non tenere sveglio il database (piano gratuito Neon) lo interroga solo se nelle prossime ore c'è un evento.
 * È idempotente: ogni avviso parte una sola volta per utente ed evento (tabella sent_reminders).
 */
export async function GET() {
  await connection(); // sempre a richiesta, mai pre-generata in fase di build
  if (!dbConfigured()) return NextResponse.json({ ok: false, reason: "no_db" });
  const now = Date.now();
  // avvisi in diretta (sci, scherma): a ogni chiamata, ma solo se c'è una gara in corso
  let live: Awaited<ReturnType<typeof runLive>> | null = null;
  try {
    live = await runLive(now);
  } catch (e) {
    console.error("live:", (e as Error).message);
  }
  // cron-job.org chiama ogni 5 minuti: lavoriamo solo nel primo slot di ogni quarto d'ora,
  // così il database (piano gratuito) resta spento il più possibile. Nessuna query negli altri giri.
  if (new Date(now).getUTCMinutes() % 15 >= 5) return NextResponse.json({ ok: true, idle: "slot", live });
  // una volta al giorno (verso le 4 italiane) usa la chiave Brevo in sola lettura,
  // così non scade per inattività (Brevo la disattiva dopo 90 giorni senza utilizzo)
  if (romeHour(now) === 4 && new Date(now).getUTCMinutes() < 5) await keepBrevoAlive();

  const events = eventsInRange(dayKey(new Date(now)), 2).filter((e) => {
    if (e.timeTbd) return false;
    const start = new Date(e.start).getTime();
    return start > now - 10 * 60000 && start < now + MAX_LEAD + CADENCE;
  });
  if (!events.length) return NextResponse.json({ ok: true, idle: true, live });
  const db = sql();
  // al massimo un giro ogni 5 minuti, anche se l'indirizzo viene chiamato più spesso
  const lock = (await db`insert into rate_limits (key, window_start, count) values ('cron:reminders', now(), 1)
    on conflict (key) do update set window_start = now(), count = rate_limits.count + 1
    where rate_limits.window_start < now() - interval '8 minutes' returning key`) as unknown[];
  if (!lock.length) return NextResponse.json({ ok: true, skipped: true, live });
  await loadPeople(); // chi segue un giocatore riceve gli avvisi delle partite delle sue squadre

  const users = (await db`select u.id, u.telegram_id, u.telegram_notify, u.prefs,
      exists(select 1 from push_subscriptions p where p.user_id = u.id) as has_push
    from users u where u.prefs is not null
      and ((u.telegram_id is not null and u.telegram_notify) or exists(select 1 from push_subscriptions p where p.user_id = u.id))`) as {
    id: string; telegram_id: string | null; telegram_notify: boolean; prefs: Prefs; has_push: boolean;
  }[];

  let sent = 0;
  for (const u of users) {
    const prefs = { ...defaultPrefs(), ...u.prefs };
    const lead = Math.min(Math.max(prefs.reminderMinutes ?? 15, 0), 120) * 60000;
    for (const e of events) {
      const start = new Date(e.start).getTime();
      // finestra: dall'ultimo giro utile prima di "lead" fino a 10 minuti dopo l'inizio
      if (now < start - lead - CADENCE + 60000 || now > start + 10 * 60000) continue;
      const reason = matchReason(prefs, e);
      if (!reason || !NOTIFY.has(reason)) continue;
      const fresh = (await db`insert into sent_reminders (user_id, event_id) values (${u.id}, ${e.id})
        on conflict do nothing returning event_id`) as unknown[];
      if (!fresh.length) continue;

      const mins = Math.round((start - now) / 60000);
      const at = hhmm(e.start);
      const when =
        mins < -1 ? `È iniziato alle ${at}` : mins <= 1 ? `Sta per iniziare (ore ${at})` : mins < 60 ? `Tra ${mins} minuti, alle ${at}` : `Alle ${at}`;
      const tv = e.tv.length ? ` · 📺 ${e.tv.map((t) => t.name).join(", ")}` : "";
      // la fase solo se non è già nel titolo («Finale» in «Mondiale per club · Finale»)
      const phase = e.phase && !e.title.toLowerCase().includes(e.phase.toLowerCase()) ? ` · ${e.phase}` : "";
      const note = {
        title: eventSummary(e),
        body: `${when} · ${competitionOf(e.competitionId).name}${phase}${tv}`,
        url: `/evento/${encodeURIComponent(e.id)}`,
      };
      if (u.has_push) await sendPush(u.id, note, e.id);
      if (u.telegram_id && u.telegram_notify) {
        const ok = await sendTelegram(u.telegram_id, note);
        if (!ok) await db`update users set telegram_notify = false where id = ${u.id}`;
      }
      sent++;
    }
  }
  // pulizia periodica
  await db`delete from sent_reminders where sent_at < now() - interval '7 days'`;
  await db`delete from login_tokens where expires_at < now() - interval '1 day'`;
  await db`delete from sessions where expires_at < now()`;
  return NextResponse.json({ ok: true, users: users.length, sent, live });
}
