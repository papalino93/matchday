import type { SportEvent, TvChannel } from "./types";
import { COVERAGE, eventsInRange } from "@/data/events";
import { competitionOf } from "@/data/competitions";
import { eventTier } from "./prefs";
import { addDays, dayKey } from "./time";

/** Competizioni di fascia ★★ che meritano comunque una pagina speciale. */
const SPECIAL = new Set([
  "grandi-giri", "grandi-giri-donne", "sei-nazioni", "atp-finals", "davis-cup", "eurolega-f4", "tour-de-ski",
  "mondiale-u17-calcio", "europeo-u21-calcio", "mondiale-u19-basket", "mondiali-juniores-sci", "mondiali-pista",
  "mondiali-ciclocross", "europei-atletica-indoor", "giochi-europei-2027", "universiadi-2027", "dakar",
  "mondiali-vasca-corta", "europei-vasca-corta", "cross-europei", "major-golf", "supercoppa-italiana",
]);
/** Stagioni intere, non "eventi": niente pagina speciale. */
const EXCLUDE = new Set(["olimpiadi-la-2028", "olimpiadi-invernali-2030"]);
const GAP_DAYS = 21;

export type BigEvent = {
  slug: string;
  competitionId: string;
  name: string;
  sportId: string;
  from: string;
  to: string;
  venue: string | null;
  italians: boolean;
  tv: TvChannel[];
  events: SportEvent[];
};

function groupName(compId: string, events: SportEvent[]): string {
  const comp = competitionOf(compId);
  if (compId.startsWith("grandi-giri") || compId === "major-golf") {
    const first = events[0].title.split(/[,:·–]/)[0].trim();
    if (first) return first;
  }
  return comp.name.replace(/\s*\([^)]*\)/g, "").trim();
}

function mainVenue(events: SportEvent[]): string | null {
  const count = new Map<string, number>();
  for (const e of events) if (e.venue) count.set(e.venue, (count.get(e.venue) ?? 0) + 1);
  // a parità vince la sede dell'ultimo appuntamento (di solito la finale)
  const last = [...events].reverse().find((e) => e.venue)?.venue;
  const best = [...count.entries()].sort((a, b) => b[1] - a[1] || (b[0] === last ? 1 : 0) - (a[0] === last ? 1 : 0))[0];
  return best && best[1] >= events.length / 2 ? best[0] : null;
}

const daysApart = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Tutti i grandi eventi (gruppi di gare della stessa competizione) dei prossimi 12 mesi. */
export function bigEvents(fromKey = dayKey(new Date()), days = 380): BigEvent[] {
  const byComp = new Map<string, SportEvent[]>();
  for (const e of eventsInRange(addDays(fromKey, -14), days + 14)) {
    if (EXCLUDE.has(e.competitionId)) continue;
    const big = competitionOf(e.competitionId).tier === 3 || SPECIAL.has(e.competitionId);
    if (!big) continue;
    const list = byComp.get(e.competitionId) ?? [];
    list.push(e);
    byComp.set(e.competitionId, list);
  }
  const out: BigEvent[] = [];
  for (const [compId, list] of byComp) {
    list.sort((a, b) => a.start.localeCompare(b.start));
    const groups: SportEvent[][] = [];
    for (const e of list) {
      const g = groups[groups.length - 1];
      if (g && daysApart(g[g.length - 1].start, e.start) <= GAP_DAYS) g.push(e);
      else groups.push([e]);
    }
    for (const g of groups) {
      const from = dayKey(new Date(g[0].start));
      const to = dayKey(new Date(g[g.length - 1].start));
      if (to < fromKey) continue; // già concluso
      const tv = new Map<string, TvChannel>();
      for (const e of g) for (const t of e.tv) tv.set(t.name, t);
      out.push({
        slug: groups.length > 1 ? `${compId}--${from}` : compId,
        competitionId: compId,
        name: groupName(compId, g),
        sportId: g[0].sportId,
        from,
        to,
        venue: mainVenue(g),
        italians: g.some((e) => e.italians),
        tv: [...tv.values()],
        events: g,
      });
    }
  }
  return out.sort((a, b) => a.from.localeCompare(b.from) || maxTier(b) - maxTier(a));
}

export function maxTier(b: BigEvent): number {
  return Math.max(...b.events.map((e) => eventTier(e)));
}

export function bigEventBySlug(slug: string, fromKey?: string): BigEvent | undefined {
  return bigEvents(fromKey).find((b) => b.slug === slug);
}

/** Tutti gli slug possibili (anche eventi appena conclusi), per generare le pagine. */
export function allBigEventSlugs(): string[] {
  return bigEvents(addDays(COVERAGE.from ?? "2026-12-01", -30)).map((b) => b.slug);
}

/** Ricerca senza dipendere dall'ora corrente (per metadati e pagine statiche). */
export function findBigEvent(slug: string): BigEvent | undefined {
  return bigEvents(addDays(COVERAGE.from ?? "2026-12-01", -30)).find((b) => b.slug === slug);
}
