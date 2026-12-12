"use client";

import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import { usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { dayKey, daysBetween, longDate } from "@/lib/time";
import { SPORTS } from "@/data/sports";
import { eventsInRange } from "@/data/events";
import { sportPref } from "@/lib/prefs";
import { competitionOf } from "@/data/competitions";
import { EventRow } from "@/components/event-views";
import { SectionTitle } from "@/components/ui";
import { Toggle } from "@/components/pref-controls";

const START = Date.UTC(2028, 6, 15, 2, 0); // cerimonia: 14 luglio 2028, sera a LA (≈ 04:00 italiane del 15)
const NEW_SPORTS = new Set(["cricket", "flag-football", "lacrosse", "squash", "baseball"]);
const TIMES = [
  ["09:00", "18:00"],
  ["12:00", "21:00"],
  ["15:00", "00:00 (+1)"],
  ["18:00", "03:00 (+1)"],
  ["20:00", "05:00 (+1)"],
];

export function OlympicsView() {
  use(browser("Il conto alla rovescia usa l'ora del dispositivo."));
  const [prefs, update] = usePrefs();
  const now = useNow();
  const today = dayKey(new Date(now));
  const ms = Math.max(0, START - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const summer = SPORTS.filter((s) => s.olympic === "summer");
  // solo Mondiali ed Europei (fascia della competizione, non della singola finale), al massimo 2 per competizione
  const perComp = new Map<string, number>();
  const road = eventsInRange(today, 366)
    .filter((e) => competitionOf(e.competitionId).tier === 3 && SPORTS.find((s) => s.id === e.sportId)?.olympic === "summer")
    .filter((e) => {
      const n = perComp.get(e.competitionId) ?? 0;
      perComp.set(e.competitionId, n + 1);
      return n < 2;
    })
    .slice(0, 15);
  const followAll = () =>
    update((p) => {
      const sports = { ...p.sports };
      for (const s of summer) {
        const cur = sportPref(p, s.id);
        if (cur.level === "never") sports[s.id] = { ...cur, level: "big", minTier: 3 };
      }
      return { ...p, sports };
    });
  const hidden = summer.filter((s) => sportPref(prefs, s.id).level === "never").length;
  const [allQuals, setAllQuals] = useState(false);
  const quals = eventsInRange(today, 366).filter((e) => e.laQual);
  const qualsShown = allQuals ? quals : quals.slice(0, 8);

  return (
    <div className="pt-6">
      <section className="relative overflow-hidden rounded-[32px] border border-gold/40 p-6 sm:p-10 bg-[radial-gradient(900px_420px_at_100%_0%,rgba(173,150,101,.28),transparent_60%),linear-gradient(135deg,#1e2d45,#0d1628)]">
        <div aria-hidden className="absolute right-[-40px] bottom-[-60px] flex gap-[-20px] opacity-[0.13]">
          {["#0081C8", "#FCB131", "#000", "#00A651", "#EE334E"].map((c, i) => (
            <span key={c} className="size-40 rounded-full border-[14px] -ml-10" style={{ borderColor: c, marginTop: i % 2 ? 60 : 0 }} />
          ))}
        </div>
        <p className="tag text-gold-hi relative">Giochi della XXXIV Olimpiade</p>
        <h1 className="relative text-4xl sm:text-6xl font-black leading-[0.95] tracking-tight mt-3">
          Los Angeles<br />2028
        </h1>
        <p className="relative text-[#c5cddc] mt-4 max-w-xl leading-relaxed">
          Dal 14 al 30 luglio 2028; Paralimpiadi dal 15 al 27 agosto. matchday nasce per arrivarci pronti: ogni gara
          che ti interessa, convertita in ora italiana, con promemoria.
        </p>
        <div className="relative grid grid-cols-3 gap-3 mt-7 max-w-md" role="timer" aria-label={`Mancano ${d} giorni`}>
          {[[d, "giorni"], [h, "ore"], [m, "minuti"]].map(([v, l]) => (
            <div key={l} className="rounded-2xl bg-navy-950/50 border border-line text-center py-3">
              <b className="block font-display text-3xl sm:text-4xl font-black tabular-nums">{v}</b>
              <span className="text-xs text-muted">{l}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-5 mt-6">
        <section className="rounded-[var(--radius-card)] border border-line bg-navy-900 p-6">
          <h2 className="text-xl font-black">Il fuso orario</h2>
          <p className="text-sm text-muted mt-1 mb-4">
            Los Angeles è 9 ore indietro rispetto all&apos;Italia. Molte finali saranno nella notte italiana: matchday ti
            mostra sempre l&apos;orario di casa.
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="font-semibold pb-2">A Los Angeles</th>
                <th className="font-semibold pb-2">In Italia</th>
              </tr>
            </thead>
            <tbody>
              {TIMES.map(([a, b]) => (
                <tr key={a} className="border-t border-line">
                  <td className="py-2 font-display font-bold tabular-nums">{a}</td>
                  <td className="py-2 font-display font-bold tabular-nums text-gold-hi">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="rounded-[var(--radius-card)] border border-line bg-navy-900 p-6">
          <h2 className="text-xl font-black">Cosa troverai qui</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-[#c5cddc]">
            <li>🗓️ Il programma completo gara per gara, appena sarà pubblicato.</li>
            <li>🇮🇹 Filtro «solo con italiani» per ogni sport, e le gare dei tuoi atleti sempre in evidenza.</li>
            <li>⏰ Promemoria su calendario, Telegram e notifiche, anche alle 4 di notte.</li>
            <li>🥇 Finali con medaglie in palio segnalate a parte.</li>
            <li>📺 Canali Rai, Eurosport e streaming per ogni sessione.</li>
          </ul>
        </section>
      </div>

      <SectionTitle count={summer.length}>Gli sport di LA 2028</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {summer.map((s) => {
          const lvl = sportPref(prefs, s.id).level;
          return (
            <Link key={s.id} href={`/preferenze#sport-${s.id}`}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                lvl === "never" ? "border-line text-muted opacity-60" : lvl === "always" ? "border-claret-hi/50 bg-claret-hi/15" : "border-line-strong bg-white/[0.03]"
              } hover:border-gold`}>
              <span aria-hidden>{s.emoji}</span> {s.name}
              {NEW_SPORTS.has(s.id) && <span className="tag !text-[9px] text-gold-hi">Nuovo</span>}
            </Link>
          );
        })}
      </div>
      {hidden > 0 && (
        <button type="button" onClick={followAll} className="mt-4 text-sm font-semibold text-gold-hi hover:underline">
          Riattiva i {hidden} sport nascosti almeno per le Olimpiadi →
        </button>
      )}

      <section id="qualifiche" className="scroll-mt-[calc(5rem+env(safe-area-inset-top))]">
        <SectionTitle count={quals.length}>🎟️ Le gare che valgono LA 2028</SectionTitle>
        <p className="text-sm text-muted -mt-2 mb-3">
          Mondiali, tornei e prove che assegnano i posti per Los Angeles: qui si decide chi ci sarà.
        </p>
        <div className="rounded-2xl border border-line bg-white/[0.03] px-4 mb-4">
          <Toggle id="laqual-oly" checked={prefs.laQualifiers} onChange={(v) => update((p) => ({ ...p, laQualifiers: v }))}
            label="Mettile tra i miei eventi" hint="Le vedi in Oggi, Agenda e Calendario, anche negli sport che di solito non segui." />
        </div>
        {quals.length ? (
          <>
            <div className="rounded-2xl border border-line overflow-hidden">
              {qualsShown.map((e) => (
                <div key={e.id}>
                  <p className="px-4 pt-3 text-xs bg-navy-900">
                    <span className="text-muted">{longDate(dayKey(new Date(e.start)))} · {daysBetween(today, dayKey(new Date(e.start))) === 0 ? "oggi" : `tra ${daysBetween(today, dayKey(new Date(e.start)))} giorni`}</span>
                    <span className="block text-gold-hi mt-0.5">🎟️ {e.laQual}</span>
                  </p>
                  <EventRow e={e} prefs={prefs} now={now} showSport />
                </div>
              ))}
            </div>
            {quals.length > qualsShown.length && (
              <button type="button" onClick={() => setAllQuals(true)} className="mt-3 text-sm font-semibold text-gold-hi hover:underline">
                Mostra tutte le {quals.length} gare →
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">Le gare di qualificazione compariranno qui man mano che le federazioni pubblicano i calendari.</p>
        )}
      </section>

      <SectionTitle count={road.length}>Sulla strada per Los Angeles</SectionTitle>
      <p className="text-sm text-muted -mt-2 mb-4">I prossimi Mondiali ed Europei degli sport olimpici estivi. <Link href="/grandi-eventi" className="text-gold-hi hover:underline">Tutti i grandi eventi →</Link></p>
      {road.length ? (
        <div className="rounded-2xl border border-line overflow-hidden">
          {road.map((e) => (
            <div key={e.id}>
              <p className="px-4 pt-3 text-xs text-muted bg-navy-900">{longDate(dayKey(new Date(e.start)))} · tra {daysBetween(today, dayKey(new Date(e.start)))} giorni</p>
              <EventRow e={e} prefs={prefs} now={now} showSport />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">I grandi eventi compariranno qui man mano che il calendario si aggiorna.</p>
      )}
    </div>
  );
}
