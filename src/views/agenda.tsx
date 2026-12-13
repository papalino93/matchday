"use client";

import { hotReason } from "@/lib/hot";
import Link from "next/link";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { addDays, dayKey, longDate, relativeLabel } from "@/lib/time";
import { eventTier, isFavorite, matchReason } from "@/lib/prefs";
import { eventsInRange } from "@/data/events";
import { SPORT_BY_ID } from "@/data/sports";
import { EventList, ViewSwitch } from "@/components/event-views";
import { EmptyState } from "@/components/ui";
import { DataNotice } from "@/components/notices";
import { FollowingBar } from "@/components/following";
import { OlympicCountdown, UpcomingReminders } from "@/components/side";
import { statusOf } from "@/lib/events";

type Scope = "mine" | "all";
type Quick = "none" | "fav" | "it" | "hot" | "big" | "free";
const QUICK: [Quick, string][] = [
  ["none", "Tutto"],
  ["fav", "♥ Preferiti"],
  ["it", "🇮🇹 Italiani in gara"],
  ["hot", "🔥 Momenti caldi"],
  ["big", "⭐ Grandi eventi"],
  ["free", "📺 In chiaro"],
];
const RANGES = [7, 14, 30];

export function AgendaView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs] = usePrefs();
  const now = useNow();
  const today = dayKey(new Date(now));
  const [scope, setScope] = useState<Scope>("mine");
  const [quick, setQuick] = useState<Quick>("none");
  const [sport, setSport] = useState<string>("");
  const [range, setRange] = useState(14);

  const base = useMemo(
    () => eventsInRange(today, range).filter((e) => statusOf(e, now) !== "finished" || dayKey(new Date(e.start)) === today),
    [today, range, now],
  );
  const scoped = base.filter((e) => (scope === "mine" ? matchReason(prefs, e) : true));
  const filtered = scoped.filter((e) => {
    if (sport && e.sportId !== sport) return false;
    if (quick === "fav") return isFavorite(prefs, e);
    if (quick === "it") return e.italians;
    if (quick === "hot") return !!hotReason(e);
    if (quick === "big") return eventTier(e) >= 2;
    if (quick === "free") return e.tv.some((t) => t.free);
    return true;
  });
  // nel menu ci sono tutti gli sport del periodo: prima quelli dei tuoi eventi, poi gli altri (che aprono «Tutti»)
  const byName = (a: string, b: string) => (SPORT_BY_ID[a]?.name ?? a).localeCompare(SPORT_BY_ID[b]?.name ?? b, "it");
  const countBy = (list: typeof base) => list.reduce<Record<string, number>>((m, e) => ((m[e.sportId] = (m[e.sportId] ?? 0) + 1), m), {});
  const mineCount = countBy(base.filter((e) => matchReason(prefs, e)));
  const allCount = countBy(base);
  const mineSports = Object.keys(mineCount).sort(byName);
  const otherSports = Object.keys(allCount).filter((k) => !mineCount[k]).sort(byName);
  const label = (k: string, n: number) => `${SPORT_BY_ID[k]?.emoji ?? ""} ${SPORT_BY_ID[k]?.name ?? k} · ${n}`;
  const chooseScope = (k: Scope) => {
    setScope(k);
    if (k === "mine" && sport && !mineCount[sport]) setSport("");
  };
  const chooseSport = (k: string) => {
    setSport(k);
    if (k && scope === "mine" && !mineCount[k]) setScope("all");
  };
  const days = Array.from({ length: range }, (_, i) => addDays(today, i))
    .map((k) => [k, filtered.filter((e) => dayKey(new Date(e.start)) === k)] as const)
    .filter(([, list]) => list.length);

  const quickCount = (q: Quick) =>
    scoped.filter((e) =>
      (!sport || e.sportId === sport) &&
      (q === "fav" ? isFavorite(prefs, e) : q === "it" ? e.italians : q === "hot" ? !!hotReason(e) : q === "big" ? eventTier(e) >= 2 : q === "free" ? e.tv.some((t) => t.free) : true),
    ).length;

  return (
    <div className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tag text-gold-tx">Agenda</p>
          <h1 className="text-3xl sm:text-4xl font-black mt-1">Prossimi {range} giorni</h1>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-full border border-line bg-fg/[0.04] p-1" role="group" aria-label="Quali eventi">
            {([["mine", "Per te"], ["all", "Tutti"]] as [Scope, string][]).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={scope === k} onClick={() => chooseScope(k)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-display font-semibold ${scope === k ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}>
                {l}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="range">Periodo</label>
          <select id="range" value={range} onChange={(e) => setRange(Number(e.target.value))}
            className="rounded-full border border-line bg-navy-900 px-3 text-[13px] font-semibold">
            {RANGES.map((r) => <option key={r} value={r}>{r} giorni</option>)}
          </select>
        </div>
      </div>
      <DataNotice day={addDays(today, range - 1)} />
      {scope === "mine" && <FollowingBar prefs={prefs} className="mt-4" />}

      <div className="grid lg:grid-cols-[220px_1fr] xl:grid-cols-[220px_1fr_280px] gap-6 mt-6">
        <aside aria-label="Filtri" className="lg:sticky lg:top-24 self-start">
          <div className="flex lg:flex-col gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 lg:mx-0 lg:px-0" role="group" aria-label="Filtri rapidi">
            {QUICK.filter(([k]) => k !== "hot" || quick === k || quickCount(k) > 0).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={quick === k} onClick={() => setQuick(k)}
                className={`shrink-0 flex justify-between gap-3 items-center rounded-xl px-3 py-2 text-[13px] font-semibold border lg:border-transparent transition-colors ${
                  quick === k ? "bg-indigo-600 text-fg border-transparent" : "text-ink-soft border-line hover:bg-fg/5"
                }`}>
                <span>{l}</span>
                <span className={`font-display text-[11px] ${quick === k ? "text-fg/85" : "text-muted"}`}>{quickCount(k)}</span>
              </button>
            ))}
          </div>
          {Object.keys(allCount).length > 1 && (
            <div className="mt-3 lg:mt-5">
              <label htmlFor="sport" className="tag text-muted block mb-2">Sport</label>
              <select id="sport" value={sport} onChange={(e) => chooseSport(e.target.value)}
                className="w-full rounded-xl border border-line bg-navy-900 px-3 py-2 text-[13px]">
                <option value="">Tutti gli sport</option>
                {scope === "mine" ? (
                  <>
                    {mineSports.length > 0 && (
                      <optgroup label="Nei tuoi eventi">
                        {mineSports.map((k) => <option key={k} value={k}>{label(k, mineCount[k])}</option>)}
                      </optgroup>
                    )}
                    {otherSports.length > 0 && (
                      <optgroup label="Altri sport (mostra tutti gli eventi)">
                        {otherSports.map((k) => <option key={k} value={k}>{label(k, allCount[k])}</option>)}
                      </optgroup>
                    )}
                  </>
                ) : (
                  Object.keys(allCount).sort(byName).map((k) => <option key={k} value={k}>{label(k, allCount[k])}</option>)
                )}
              </select>
              {scope === "mine" && otherSports.length > 0 && (
                <p className="text-xs text-muted mt-2 leading-snug">
                  In alto gli sport dei tuoi eventi; scegliendo uno degli altri vedi tutti i suoi eventi.{" "}
                  <Link href="/preferenze#sport" className="underline hover:text-fg">Scegli cosa seguire</Link>.
                </p>
              )}
            </div>
          )}
        </aside>

        <div className="min-w-0 space-y-8">
          {days.length > 0 && (
            <div className="flex justify-end !mb-1">
              <ViewSwitch />
            </div>
          )}
          {days.length ? (
            days.map(([k, list]) => (
              <section key={k} aria-labelledby={`d-${k}`}>
                <h2 id={`d-${k}`} className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-navy-950/85 backdrop-blur font-display font-extrabold text-lg flex items-baseline gap-2">
                  {relativeLabel(k, today) === longDate(k) ? longDate(k) : relativeLabel(k, today)}
                  {relativeLabel(k, today) !== longDate(k) && <span className="text-sm font-semibold text-muted">{longDate(k)}</span>}
                  <span className="ml-auto text-xs font-semibold text-muted">{list.length} {list.length === 1 ? "evento" : "eventi"}</span>
                </h2>
                <EventList events={list} prefs={prefs} now={now} className="space-y-3 mt-2" />
              </section>
            ))
          ) : (
            <EmptyState title="Nessun evento con questi filtri.">
              {scope === "mine" ? "Prova a passare a «Tutti» o ad allargare le preferenze." : "Prova un altro filtro o un periodo più lungo."}
            </EmptyState>
          )}
        </div>

        <aside aria-label="Riepilogo" className="hidden xl:block space-y-4 sticky top-24 self-start">
          <OlympicCountdown now={now} />
          <UpcomingReminders prefs={prefs} now={now} />
        </aside>
      </div>
    </div>
  );
}
