import "server-only";
import { sql } from "@/lib/server/db";
import { sendPush, sendTelegram } from "@/lib/server/notify";
import { addDays, dayKey } from "@/lib/time";
import { eventsInRange } from "@/data/events";
import { defaultPrefs, matchReason, type Prefs } from "@/lib/prefs";
import { loadPeople, personOf } from "@/lib/people";
import { alertsFor, inWindow, normName, type LiveAlert } from "./alerts";

/** Motivi per cui un evento ti manda gli aggiornamenti: gli stessi dei promemoria. */
const NOTIFY = new Set(["reminder", "team", "athlete"]);

type User = { id: string; telegram_id: string | null; telegram_notify: boolean; prefs: Prefs; has_push: boolean };

// chiavi già inviate da questa istanza: evita di chiedere al database a ogni giro
const sentHere = new Set<string>();

/**
 * Un giro degli avvisi in diretta. Non tocca il database se in questo momento non c'è una gara
 * di sci o scherma in corso, né se dai dati non esce niente di nuovo.
 */
export async function runLive(now: number): Promise<{ events: number; sent: number }> {
  const today = dayKey(new Date(now));
  const events = eventsInRange(addDays(today, -4), 6).filter((e) => (e.sportId === "sci-alpino" || e.sportId === "scherma") && !e.timeTbd && inWindow(e, now));
  if (!events.length) return { events: 0, sent: 0 };

  const found: { e: (typeof events)[number]; a: LiveAlert }[] = [];
  for (const e of events) for (const a of await alertsFor(e, now)) if (!sentHere.has(`${e.id}|${a.key}`)) found.push({ e, a });
  if (!found.length) return { events: events.length, sent: 0 };

  const db = sql();
  await loadPeople();
  const users = ((await db`select u.id, u.telegram_id, u.telegram_notify, u.prefs,
      exists(select 1 from push_subscriptions p where p.user_id = u.id) as has_push
    from users u where u.prefs is not null
      and ((u.telegram_id is not null and u.telegram_notify) or exists(select 1 from push_subscriptions p where p.user_id = u.id))`) as User[])
    .map((u) => ({ ...u, prefs: { ...defaultPrefs(), ...u.prefs } }))
    .filter((u) => u.prefs.liveAlerts !== false);
  const fansOf = (u: User) => new Set(u.prefs.athletes.map((id) => personOf(id)?.name).filter(Boolean).map((n) => normName(n!)));
  const fans = new Map(users.map((u) => [u.id, fansOf(u)]));

  let sent = 0;
  for (const { e, a } of found) {
    const to = users.filter((u) => (a.to === "event" ? NOTIFY.has(matchReason(u.prefs, e) ?? "") : fans.get(u.id)!.has((a.to as { fan: string }).fan)));
    // un avviso per un atleta che nessuno segue non va nemmeno segnato
    if (!to.length && a.to !== "event") continue;
    const fresh = (await db`insert into live_alerts (event_id, key) values (${e.id}, ${a.key}) on conflict do nothing returning key`) as unknown[];
    sentHere.add(`${e.id}|${a.key}`);
    if (!fresh.length) continue;
    const note = { title: a.title, body: a.body, url: `/evento/${encodeURIComponent(e.id)}`, link: a.official };
    for (const u of to) {
      if (u.has_push) await sendPush(u.id, note, `${e.id}:${a.key}`);
      if (u.telegram_id && u.telegram_notify) {
        const ok = await sendTelegram(u.telegram_id, note);
        if (!ok) await db`update users set telegram_notify = false where id = ${u.id}`;
      }
      sent++;
    }
  }
  if (sent) await db`delete from live_alerts where sent_at < now() - interval '10 days'`;
  return { events: events.length, sent };
}
