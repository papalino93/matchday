"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { useAccount } from "@/lib/account";
import { addDays, dayKey, daysBetween, hhmm, longDate, longDateY, relativeLabel, shortDay } from "@/lib/time";
import { bigEventOf } from "@/lib/big-events";
import { eventsInRange, COVERAGE } from "@/data/events";
import { ATHLETE_BY_ID, TEAM_BY_ID } from "@/data/entities";
import { sportOf } from "@/data/sports";
import { personOf, peopleReady, usualEventFor } from "@/lib/people";
import { headTitle, statusOf } from "@/lib/events";
import { competitionOf, competitionShort } from "@/data/competitions";
import { EventRow, TeamDot, hasMark } from "@/components/event-views";
import { VideoButton } from "@/components/videos";
import { BellButton, EmptyState, LiveBadge, Result, TvLabel } from "@/components/ui";
import type { Prefs } from "@/lib/prefs";
import type { SportEvent } from "@/lib/types";

type Sure = "sure" | "maybe";
interface Followed {
  id: string;
  kind: "team" | "athlete";
  name: string;
  sub: string;
  sportId: string;
  /** Competizioni abituali (atleti): servono a dire dove li vedrai. */
  compIds: string[];
  match: (e: SportEvent) => Sure | null;
}

/** Squadre e atleti seguiti, con la regola che lega ciascuno ai suoi eventi. */
function followed(p: Prefs): Followed[] {
  const out: Followed[] = [];
  for (const id of p.teams) {
    const t = TEAM_BY_ID[id];
    if (!t) continue;
    out.push({
      id, kind: "team", name: t.name, sportId: t.sportId, compIds: [],
      sub: `${sportOf(t.sportId).name}${t.category === "femminile" ? " · femminile" : t.category === "giovanile" ? " · giovanile" : ""}${t.italyNational ? " · Nazionale" : ""}`,
      match: (e) => (e.homeId === id || e.awayId === id || (t.allEvents && e.sportId === t.sportId) ? "sure" : null),
    });
  }
  for (const id of p.athletes) {
    const x = personOf(id);
    const a = ATHLETE_BY_ID[id];
    if (!x && !a) continue;
    const sportId = x?.sportId ?? a!.sportId;
    const teams = (x?.teamIds ?? []).map((t) => TEAM_BY_ID[t]?.name).filter(Boolean) as string[];
    out.push({
      id, kind: "athlete", name: x?.name ?? a!.name, sportId, compIds: x?.compIds ?? [],
      sub: [sportOf(sportId).name, x?.role, [...teams, ...(x?.clubs ?? [])].slice(0, 2).join(", ")].filter(Boolean).join(" · "),
      match: (e) => {
        if (e.athleteIds?.includes(id)) return "sure";
        if (!x) return null;
        if (x.teamIds && ((e.homeId && x.teamIds.includes(e.homeId)) || (e.awayId && x.teamIds.includes(e.awayId)))) return "sure";
        // gara della sua disciplina senza lista iscritti: di solito c'è, ma non è confermato
        if (usualEventFor(x, e)) return "maybe";
        return null;
      },
    });
  }
  return out;
}

export function FollowingView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs] = usePrefs();
  const now = useNow();
  const today = dayKey(new Date(now));
  const account = useAccount();
  const ready = !prefs.athletes.length || peopleReady();

  const horizon = COVERAGE.to ? Math.max(1, daysBetween(today, COVERAGE.to) + 1) : 366;
  const upcoming = useMemo(
    () => eventsInRange(today, horizon).filter((e) => statusOf(e, now) !== "finished").sort((a, b) => a.start.localeCompare(b.start)),
    [today, horizon, now],
  );
  const recent = useMemo(
    () => [...eventsInRange(addDays(today, -10), 11)].filter((e) => statusOf(e, now) === "finished").sort((a, b) => b.start.localeCompare(a.start)),
    [today, now],
  );
  const list = ready ? followed(prefs) : [];
  // prima chi gioca prima: chi non ha niente in calendario va in fondo
  const cards = list
    .map((f) => ({ f, next: upcoming.filter((e) => f.match(e)), last: recent.find((e) => f.match(e) === "sure") }))
    .sort((a, b) => (a.next[0]?.start ?? "9").localeCompare(b.next[0]?.start ?? "9"));

  const notify = account.user && (account.user.telegramNotify || account.user.pushDevices > 0);
  const where = account.user?.telegramNotify ? "su Telegram" : "sul telefono";

  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <h1 className="font-display font-black text-3xl">⭐ Seguiti</h1>
      <p className="text-ink-soft mt-2 text-[15px] leading-relaxed">
        Le squadre e gli atleti che hai scelto, uno per uno: quando tocca a loro, contro chi e dove vederli. Meglio pochi e buoni: qui contano quelli che non vuoi perderti.
      </p>

      <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${notify ? "border-mint/40 bg-mint/10" : "border-gold/40 bg-gold/10"}`}>
        {notify ? (
          <>🔔 Ti avvisiamo {where} {prefs.reminderMinutes} minuti prima di ogni loro gara. <Link href="/account" className="font-semibold underline underline-offset-2">Cambia</Link></>
        ) : (
          <>🔕 Per ricevere un avviso prima di ogni loro gara <Link href="/account" className="font-semibold underline underline-offset-2">accedi e attiva Telegram o le notifiche</Link>. Bastano due minuti.</>
        )}
      </div>

      {!ready ? (
        <div className="mt-6 space-y-4" aria-busy="true">
          <div className="skeleton rounded-2xl h-40" />
          <div className="skeleton rounded-2xl h-40" />
        </div>
      ) : !cards.length ? (
        <div className="mt-6">
          <EmptyState title="Non segui ancora nessuno">
            Aggiungi le tue squadre e i tuoi atleti dai preferiti: qui vedrai per ognuno la prossima gara e tutto il suo calendario.
            <Link href="/preferenze#preferiti" className="block mt-4 mx-auto w-fit rounded-full bg-gold text-deep font-display font-bold px-4 py-2 hover:bg-gold-hi">Scegli i preferiti</Link>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {cards.map(({ f, next, last }) => (
            <FollowedCard key={f.kind + f.id} f={f} next={next} last={last} prefs={prefs} now={now} today={today} />
          ))}
          <p className="text-sm text-muted text-center pt-2">
            <Link href="/preferenze#preferiti" className="font-semibold text-gold-tx hover:underline">Aggiungi o togli preferiti →</Link>
          </p>
        </div>
      )}
    </div>
  );
}

interface MaybeGroup { key: string; name: string; when: string; venue?: string | null; count: number; href: string }

/** Le gare «probabili» raccolte per manifestazione: «Mondiali di atletica · 10–19 set», non trenta righe. */
function maybeGroups(list: SportEvent[], today: string): MaybeGroup[] {
  const out: MaybeGroup[] = [];
  const seen = new Map<string, MaybeGroup>();
  for (const e of list) {
    const b = bigEventOf(e.id);
    const k = dayKey(new Date(e.start));
    if (b) {
      const g = seen.get(b.slug);
      if (g) { g.count++; continue; }
      const one = b.from === b.to;
      const ng: MaybeGroup = { key: b.slug, name: b.name, venue: b.venue, count: 1, href: `/grandi-eventi/${b.slug}`, when: one ? dayLabel(b.from, today) : rangeLabel(b.from, b.to, today) };
      seen.set(b.slug, ng);
      out.push(ng);
    } else {
      out.push({ key: e.id, name: shortTitle(e), venue: e.venue, count: 1, href: `/evento/${encodeURIComponent(e.id)}`, when: `${dayLabel(k, today)}${e.timeTbd ? "" : `, ore ${hhmm(e.start)}`}` });
    }
  }
  return out;
}

/** «Oggi», «Domani», «Sabato 6 marzo», con l'anno se non è quello in corso. */
function dayLabel(k: string, today: string): string {
  const r = relativeLabel(k, today);
  return r === longDate(k) ? longDateY(k, today) : r;
}

/** Senza il nome della competizione davanti («Altre corse WorldTour · Strade Bianche» → «Strade Bianche»). */
function shortTitle(e: SportEvent): string {
  const t = headTitle(e);
  const c = competitionOf(e.competitionId)?.name;
  return c && t.startsWith(`${c} · `) ? t.slice(c.length + 3) : t;
}

function rangeLabel(from: string, to: string, today: string): string {
  const y = from.slice(0, 4) !== today.slice(0, 4) ? ` ${from.slice(0, 4)}` : "";
  return `${shortDay(from)} – ${shortDay(to)}${y}`;
}

function countdown(e: SportEvent, now: number, today: string): string {
  const k = dayKey(new Date(e.start));
  const d = daysBetween(today, k);
  if (d === 0) {
    const min = Math.round((new Date(e.start).getTime() - now) / 60000);
    if (min <= 0) return "Sta per iniziare";
    if (min < 60) return `Fra ${min} minuti`;
    return `Oggi${e.timeTbd ? "" : ` alle ${hhmm(e.start)}`}`;
  }
  if (d === 1) return `Domani${e.timeTbd ? "" : ` alle ${hhmm(e.start)}`}`;
  if (d < 7) return `Fra ${d} giorni`;
  if (d < 60) return `Fra ${Math.round(d / 7)} settiman${Math.round(d / 7) === 1 ? "a" : "e"}`;
  return `Fra ${Math.round(d / 30)} mesi`;
}

function FollowedCard({ f, next, last, prefs, now, today }: { f: Followed; next: SportEvent[]; last?: SportEvent; prefs: Prefs; now: number; today: string }) {
  const [all, setAll] = useState(false);
  const first = next[0];
  const sureFirst = first ? f.match(first) === "sure" : false;
  const rest = next.slice(1).filter((e) => f.match(e) === "sure");
  const maybe = next.slice(1).filter((e) => f.match(e) === "maybe");
  const shown = all ? rest : rest.slice(0, 4);
  const [allMaybe, setAllMaybe] = useState(false);
  const groups = maybeGroups(maybe, today);
  const sureCount = next.filter((e) => f.match(e) === "sure").length;
  const firstKey = first ? dayKey(new Date(first.start)) : "";
  const comps = [...new Set(f.compIds.map((c) => competitionOf(c)?.name).filter(Boolean))].slice(0, 4) as string[];

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-navy-900 overflow-hidden" aria-labelledby={`f-${f.id}`}>
      <header className="flex items-center gap-3 px-4 sm:px-5 pt-4">
        <span className="size-11 shrink-0 rounded-xl bg-fg/[0.06] grid place-items-center text-2xl" aria-hidden>
          {f.kind === "team" && hasMark(f.id) ? <TeamDot id={f.id} className="size-6" /> : sportOf(f.sportId).emoji}
        </span>
        <span className="min-w-0 flex-1">
          <h2 id={`f-${f.id}`} className="font-display font-extrabold text-lg leading-tight text-balance">{f.name}</h2>
          <span className="block text-xs text-muted line-clamp-2">{f.sub}</span>
        </span>
        <span className="shrink-0 text-xs text-muted text-right leading-tight">
          <b className="block font-display text-base text-fg tabular-nums">{sureCount || maybeGroups(next, today).length}</b>
          {sureCount ? "in calendario" : maybeGroups(next, today).length === 1 ? "probabile" : "probabili"}
        </span>
      </header>

      {first ? (
        <div className="relative mx-4 sm:mx-5 mt-4 rounded-2xl border border-gold/40 bg-gold/[0.08] p-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="tag text-gold-tx">{statusOf(first, now) === "live" ? "Adesso" : "Prossima"}</span>
            {statusOf(first, now) === "live" ? <LiveBadge /> : <span className="font-display font-extrabold text-[15px]">{countdown(first, now, today)}</span>}
            {!sureFirst && <span className="tag text-muted normal-case tracking-normal">da confermare</span>}
          </div>
          <Link href={`/evento/${encodeURIComponent(first.id)}`} className="block mt-2 font-display font-bold text-xl leading-snug hover:underline after:absolute after:inset-0">
            {shortTitle(first)}
          </Link>
          <p className="text-sm text-ink-soft mt-1">
            {relativeLabel(firstKey, today) === longDate(firstKey) ? longDateY(firstKey, today) : `${relativeLabel(firstKey, today)}, ${longDate(firstKey).toLowerCase()}`}
            {first.timeTbd ? " · orario da definire" : ` · ore ${hhmm(first.start)}`} · {competitionShort(first.competitionId)}
          </p>
          <div className="flex items-center justify-between gap-3 mt-2">
            <TvLabel e={first} className="text-sm" />
            <span className="relative z-10 flex items-center gap-2"><VideoButton e={first} compact /><BellButton e={first} now={now} compact /></span>
          </div>
          {!sureFirst && (
            <p className="text-xs text-muted mt-2">È una gara della sua disciplina: di solito c&apos;è, ma l&apos;iscrizione non è ancora ufficiale. Lo segniamo appena esce la lista.</p>
          )}
        </div>
      ) : (
        <p className="mx-4 sm:mx-5 mt-4 rounded-2xl border border-dashed border-line-strong p-4 text-sm text-ink-soft">
          Niente in calendario {COVERAGE.to ? `fino al ${longDate(COVERAGE.to).toLowerCase()}` : "per ora"}.
          {comps.length > 0 && <> Lo vedrai qui appena è in gara in: {comps.join(", ")}.</>}
        </p>
      )}

      {last && (
        <p className="mx-4 sm:mx-5 mt-3 text-sm text-ink-soft flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tag text-muted">Ultima</span>
          <Link href={`/evento/${encodeURIComponent(last.id)}`} className="hover:underline">{headTitle(last)}</Link>
          <span className="text-muted">· {relativeLabel(dayKey(new Date(last.start)), today).toLowerCase()}</span>
          <Result e={last} now={now} className="text-sm" />
          {last.recap && (
            <Link href={`/evento/${encodeURIComponent(last.id)}`} className="font-semibold text-gold-tx hover:underline">
              Com&apos;è andata →
            </Link>
          )}
        </p>
      )}

      {rest.length > 0 && (
        <div className="mt-4">
          <h3 className="tag text-muted px-4 sm:px-5 mb-2">Poi</h3>
          <div className="border-t border-line">
            {shown.map((e) => (
              <EventRow key={e.id} e={e} prefs={prefs} now={now} withDate showComp />
            ))}
          </div>
          {rest.length > 4 && (
            <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="w-full border-t border-line py-3 text-sm font-semibold text-gold-tx hover:bg-fg/5">
              {all ? "Mostra meno" : `Mostra tutte le altre ${rest.length - 4}`}
            </button>
          )}
        </div>
      )}
      {maybe.length > 0 && (
        <div className="mt-4">
          <h3 className="tag text-muted px-4 sm:px-5">Probabili, da confermare</h3>
          <p className="text-xs text-muted px-4 sm:px-5 mt-1 mb-2">Appuntamenti della sua disciplina che di solito fa: li confermiamo quando escono gli iscritti.</p>
          <ul className="border-t border-line">
            {(allMaybe ? groups : groups.slice(0, 4)).map((g) => (
              <li key={g.key} className="relative border-t border-line first:border-t-0 px-4 sm:px-5 py-3 hover:bg-navy-800">
                <Link href={g.href} className="font-semibold text-[14px] leading-snug after:absolute after:inset-0">{g.name}</Link>
                <span className="block text-xs text-muted mt-0.5">
                  {g.when}{g.venue ? ` · ${g.venue}` : ""}{g.count > 1 ? ` · ${g.count} gare` : ""}
                </span>
              </li>
            ))}
          </ul>
          {groups.length > 4 && (
            <button type="button" onClick={() => setAllMaybe((v) => !v)} aria-expanded={allMaybe} className="w-full border-t border-line py-3 text-sm font-semibold text-gold-tx hover:bg-fg/5">
              {allMaybe ? "Mostra meno" : `Mostra gli altri ${groups.length - 4}`}
            </button>
          )}
        </div>
      )}
      {!rest.length && !maybe.length && <div className="h-4" />}
    </section>
  );
}
