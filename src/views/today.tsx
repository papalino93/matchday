"use client";

import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import { useSearchParams } from "next/navigation";
import { usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { dayKey, isValidDayKey, isWeekend, longDate, relativeLabel, addDays } from "@/lib/time";
import { isWomenTeamEvent, isYouthEvent, matchReason, type Prefs } from "@/lib/prefs";
import type { SportEvent } from "@/lib/types";
import { statusOf } from "@/lib/events";
import { describeDay, pickHighlight, weight } from "@/lib/describe";
import { COVERAGE, dayNote, eventsOfDay, type DayNote } from "@/data/events";
import { DayStrip } from "@/components/day-strip";
import { CompetitionGroup, EventCard, EventList, FeatureCard, groupByCompetition, TimeList, ViewSwitch } from "@/components/event-views";
import { useViewMode } from "@/lib/view-mode";
import { EmptyState, SectionTitle } from "@/components/ui";
import { DataNotice, WelcomeCard } from "@/components/notices";
import { FollowingBar } from "@/components/following";

type RestFilter = "all" | "free" | "it" | "youth" | "women";

export function TodayView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs] = usePrefs();
  const now = useNow();
  const params = useSearchParams();
  const today = dayKey(new Date(now));
  const qd = params.get("d");
  const day = isValidDayKey(qd) ? qd : today;
  const [showRest, setShowRest] = useState<string | null>(null);
  const [restFilter, setRestFilter] = useState<RestFilter>("all");
  const [mode] = useViewMode();

  const all = eventsOfDay(day);
  const mine = all.filter((e) => matchReason(prefs, e));
  const rest = all.filter((e) => !matchReason(prefs, e));
  const highlight = pickHighlight(prefs, mine, day === today ? now : undefined);
  const note = dayNote(day);
  const auto = describeDay(day, mine, all, prefs, today, now);
  const story: DayNote = mine.length && note ? note : auto;
  const weekendOpen = prefs.weekendAll && isWeekend(day);
  const restOpen = weekendOpen || showRest === day;
  // giovanili e club femminili degli sport di squadra (calcio, basket…) solo se li cerchi: un filtro a testa.
  // Negli sport individuali (nuoto, sci, atletica…) uomini e donne stanno insieme e non passano di qui.
  const youth = (e: SportEvent) => isYouthEvent(e);
  const women = (e: SportEvent) => !isYouthEvent(e) && isWomenTeamEvent(e);
  const minor = (e: SportEvent) => youth(e) || women(e);
  const youthCount = rest.filter(youth).length;
  const womenEv = rest.filter(women);
  const womenCount = womenEv.length;
  const minorCount = youthCount + womenCount;
  const womenLabel = womenEv.every((e) => e.sportId === "calcio") ? "Calcio femminile" : "Squadre femminili";
  // cambiando giorno il filtro scelto può sparire: allora si torna a «Tutti»
  const rf: RestFilter = (restFilter === "youth" && !youthCount) || (restFilter === "women" && !womenCount) ? "all" : restFilter;
  const restShown = rest.filter((e) =>
    rf === "youth" ? youth(e) : rf === "women" ? women(e) : !minor(e) && (rf === "free" ? e.tv.some((t) => t.free) : rf === "it" ? e.italians : true),
  );
  const counts = (k: string) => eventsOfDay(k).filter((e) => matchReason(prefs, e)).length;
  const others = mine.filter((e) => e.id !== highlight?.id);
  const cards = topCards(others, prefs);
  const rowsAfter = others.filter((e) => !cards.includes(e));

  // l'anno solo quando il giorno guardato non è in quello corrente
  const dateY = `${longDate(day)}${day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${day.slice(0, 4)}`}`;

  return (
    <div className="pt-5">
      <DayStrip today={today} selected={day} hrefFor={(k) => (k === today ? "/" : `/?d=${k}`)} counts={counts} />
      {/* da configurato, lo dice già il riassunto della giornata */}
      {!prefs.onboarded && <DataNotice day={day} />}

      {!prefs.onboarded ? (
        <div className="mt-6">
          <WelcomeCard />
        </div>
      ) : (
        <FollowingBar prefs={prefs} className="mt-4" />
      )}

      <section className={`grid gap-5 mt-6 ${highlight ? "lg:grid-cols-[1.35fr_1fr]" : ""}`}>
        <div className="relative overflow-hidden rounded-[28px] border border-line p-6 sm:p-8 hero-plain">
          <span aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border-[40px] border-gold/[0.07]" />
          <p className="tag text-gold-tx relative">
            {relativeLabel(day, today) === longDate(day) ? dateY : `${relativeLabel(day, today)} · ${dateY}`}
          </p>
          <h1 className="relative text-[28px] sm:text-4xl lg:text-[42px] font-black leading-[1.07] tracking-tight mt-3 mb-4 text-balance">
            {story.headline}
          </h1>
          <p className="relative text-ink-soft leading-relaxed max-w-[60ch]">{story.text}</p>
          {story.sources?.length ? (
            <p className="relative text-xs text-muted mt-4">
              Fonti:{" "}
              {story.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && " · "}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">{s.label}</a>
                </span>
              ))}
            </p>
          ) : null}
          {all.length > 0 && <div className="relative flex flex-wrap gap-2 mt-5 text-xs">
            <span className="rounded-full bg-fg/[0.07] px-3 py-1.5"><b>{mine.length}</b> per te</span>
            <span className="rounded-full bg-fg/[0.07] px-3 py-1.5"><b>{all.length}</b> in totale</span>
            {mine.some((e) => e.italians) && <span className="rounded-full bg-brunswick/70 text-mint px-3 py-1.5">🇮🇹 {mine.filter((e) => e.italians).length} con italiani</span>}
          </div>}
        </div>
        {highlight && <FeatureCard e={highlight} prefs={prefs} now={now} />}
      </section>

      {others.length > 0 && (
        <>
          <SectionTitle count={others.length}>{highlight ? "Gli altri tuoi eventi" : "I tuoi eventi"}</SectionTitle>
          <div className="-mt-1 mb-4 flex justify-end">
            <ViewSwitch />
          </div>
          {mode === "time" ? (
            <TimeList events={others} prefs={prefs} now={now} />
          ) : (
            <>
              {/* telefono: righe compatte per competizione, si legge tutto a colpo d'occhio */}
              <div className="space-y-3 sm:hidden">
                {groupByCompetition(others).map((g) => (
                  <CompetitionGroup key={g[0].id} events={g} prefs={prefs} now={now} />
                ))}
              </div>
              {/* tablet e computer: le card per i più importanti, il resto in righe */}
              <div className="hidden sm:grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((e) => (
                  <EventCard key={e.id} e={e} prefs={prefs} now={now} />
                ))}
              </div>
              {rowsAfter.length > 0 && (
                <div className="hidden sm:block mt-6">
                  <h3 className="tag text-muted mb-3">E poi, sempre per te</h3>
                  <div className="lg:columns-2 gap-4 [&>section]:mb-4 [&>section]:break-inside-avoid">
                    {groupByCompetition(rowsAfter).map((g) => (
                      <CompetitionGroup key={g[0].id} events={g} prefs={prefs} now={now} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {rest.length > 0 && (
        <>
          <SectionTitle
            count={rest.length - minorCount}
            action={
              !weekendOpen && (
                <button
                  type="button"
                  onClick={() => setShowRest(restOpen ? null : day)}
                  className="font-display font-bold text-xs rounded-full border border-line-strong px-3.5 py-1.5 hover:bg-fg/5"
                  aria-expanded={restOpen}
                >
                  {restOpen ? "Nascondi" : "Mostra tutto"}
                </button>
              )
            }
          >
            {weekendOpen ? "Weekend · tutto il resto" : "Tutto il resto"}
          </SectionTitle>
          {restOpen ? (
            <>
              <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-none" role="group" aria-label="Filtra">
                {([
                  ["all", "Tutti"],
                  ["free", "📺 In chiaro"],
                  ["it", "🇮🇹 Italiani in gara"],
                  ...(womenCount ? [["women", `${womenLabel} · ${womenCount}`]] : []),
                  ...(youthCount ? [["youth", `Giovanili · ${youthCount}`]] : []),
                ] as [RestFilter, string][]).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={rf === k}
                    onClick={() => setRestFilter(k)}
                    className={`shrink-0 text-xs font-semibold rounded-full px-3.5 py-1.5 border transition-colors ${
                      rf === k ? "bg-fg text-bg border-transparent" : "border-line text-muted hover:text-fg"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {restShown.length ? (
                <EventList events={restShown} groups={restGroups(restShown, prefs, now)} prefs={prefs} now={now} className="grid gap-3 lg:grid-cols-2 items-start" />
              ) : (
                <EmptyState title="Nessun evento con questo filtro." />
              )}
            </>
          ) : (
            <p className="text-sm text-muted">
              {rest.length - minorCount === 0 ? minorOnly(womenCount, womenLabel, youthCount) : rest.length - minorCount === 1 ? "Un altro evento" : `Altri ${rest.length - minorCount} eventi`} fuori dalle tue preferenze. Nel weekend li vedi già aperti
              {prefs.weekendAll ? "" : " se attivi l'opzione nelle Preferenze"}.
            </p>
          )}
        </>
      )}

      {!all.length && !(COVERAGE.to && day > COVERAGE.to) && <NextUp from={day} today={today} prefs={prefs} />}
    </div>
  );
}

/** «2 partite di calcio femminile e 1 delle giovanili»: quando il resto della giornata è solo questo. */
function minorOnly(women: number, womenLabel: string, youth: number): string {
  const w = women ? `${women === 1 ? "Una partita" : `${women} partite`} di ${womenLabel === "Calcio femminile" ? "calcio femminile" : "squadre femminili"}` : "";
  const y = youth ? `${youth === 1 ? "un evento" : `${youth} eventi`} delle giovanili` : "";
  const out = w && y ? `${w} e ${y}` : w || y;
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Fino a 6 card, al massimo 2 per competizione, scelte per importanza e rimesse in ordine di orario. */
/** «Tutto il resto»: prima ciò che conta (sci, calcio, tennis, italiani, in chiaro), le cose già finite in fondo. */
const SECOND_TIER_SPORTS = new Set(["basket", "volley", "rugby", "atletica", "nuoto", "biathlon", "sci-fondo", "motogp"]);
function restGroups(events: SportEvent[], prefs: Prefs, now: number): SportEvent[][] {
  const score = (g: SportEvent[]) =>
    Math.max(...g.map((e) => weight(prefs, e) + (SECOND_TIER_SPORTS.has(e.sportId) ? 6 : 0) + (e.tv.some((t) => t.free) ? 4 : 0))) -
    (g.every((e) => statusOf(e, now) === "finished") ? 200 : 0);
  return groupByCompetition(events)
    .map((g) => [g, score(g)] as const)
    .sort((a, b) => b[1] - a[1] || a[0][0].start.localeCompare(b[0][0].start))
    .map(([g]) => g);
}

function topCards(events: SportEvent[], prefs: Prefs): SportEvent[] {
  if (events.length <= 6) return events;
  const perComp = new Map<string, number>();
  const picked: SportEvent[] = [];
  for (const e of [...events].sort((a, b) => weight(prefs, b) - weight(prefs, a))) {
    const n = perComp.get(e.competitionId) ?? 0;
    if (n >= 2) continue;
    perComp.set(e.competitionId, n + 1);
    picked.push(e);
    if (picked.length === 6) break;
  }
  return picked.sort((a, b) => a.start.localeCompare(b.start));
}

/** Giornata vuota: invece di ripeterlo, indica il prossimo giorno con qualcosa per te. */
function NextUp({ from, today, prefs }: { from: string; today: string; prefs: Prefs }) {
  let next: { day: string; e: SportEvent; count: number } | null = null;
  for (let i = 1; i <= 45 && !next; i++) {
    const k = addDays(from, i);
    const mine = eventsOfDay(k).filter((e) => matchReason(prefs, e)).sort((a, b) => weight(prefs, b) - weight(prefs, a));
    if (mine.length) next = { day: k, e: mine[0], count: mine.length };
  }
  if (!next) {
    return (
      <div className="mt-8">
        <EmptyState title="Niente in vista per te nelle prossime settimane.">
          <Link href="/preferenze" className="underline">Aggiungi sport o squadre da seguire →</Link>
        </EmptyState>
      </div>
    );
  }
  const label = relativeLabel(next.day, today);
  return (
    <Link href={next.day === today ? "/" : `/?d=${next.day}`}
      className="mt-8 flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-navy-900 p-5 hover:border-line-strong transition-colors">
      <span className="min-w-0">
        <span className="tag text-gold-tx block">Il prossimo per te · {label === longDate(next.day) || next.day < today ? longDate(next.day) : `${label}, ${longDate(next.day)}`}</span>
        <b className="font-display text-lg block mt-1 truncate">{next.e.title}</b>
        <span className="text-sm text-muted">{next.count === 1 ? "1 evento per te" : `${next.count} eventi per te`}</span>
      </span>
      <span aria-hidden className="font-display text-gold-tx text-xl">→</span>
    </Link>
  );
}
