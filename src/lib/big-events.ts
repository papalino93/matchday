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
const ALL_DAYS = 3650;
const GAP_DAYS = 25; // la Vuelta dura 23 giorni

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

const NAMED_BY_TITLE = (compId: string) => compId.startsWith("grandi-giri") || compId === "major-golf";

/**
 * Il nome proprio dell'appuntamento, preso dal titolo: «Mondiali di ginnastica ritmica – inizio» → «Mondiali di ginnastica ritmica»,
 * «Giro d'Italia, 3ª tappa» → «Giro d'Italia». Le partite («Italia – Spagna») non ne hanno.
 */
function baseTitle(e: SportEvent): string | null {
  if (NAMED_BY_TITLE(e.competitionId)) return e.title.split(/[,:·–]/)[0].trim() || null;
  if (!/^(Mondiali|Europei|Coppa del Mondo)\b/i.test(e.title)) return null;
  return e.title.split(/ – |: /)[0].replace(/\s+\d{4}$/, "").trim() || null;
}

const STOP = new Set(["mondiali", "europei", "coppa", "mondo", "del", "della", "dei", "delle"]);

function groupName(compId: string, events: SportEvent[]): string {
  const compName = competitionOf(compId).name.replace(/\s*\([^)]*\)/g, "").trim();
  const bases = new Set(events.map(baseTitle).filter((b): b is string => !!b));
  if (NAMED_BY_TITLE(compId) && bases.size) return [...bases][0];
  // stessa disciplina in tutto il gruppo: il nome più preciso («Mondiali di tiro a volo», non «Mondiali di tiro a segno e a volo»)
  if (bases.size === 1) {
    const [b] = bases;
    if (b.length > 60) return compName;
    const sig = (x: string) => x.toLowerCase().replace(/[()]/g, "").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
    const compWords = sig(compName);
    const baseWords = sig(b);
    // non aggiunge niente al nome della competizione («Mondiali su pista»): resta quello
    if (baseWords.every((w) => compWords.includes(w))) return compName;
    // sotto il nome le schede mostrano comunque sport e competizione («Mondiali Divisione I A» · Mondiali di hockey su ghiaccio)
    return b;
  }
  return compName;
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
  // i gruppi si formano su tutto il calendario, non sulla finestra richiesta: così lo slug di un evento
  // (con o senza data) è lo stesso nella lista, nella pagina e nella sitemap, qualunque sia il giorno
  const until = addDays(fromKey, days);
  for (const e of eventsInRange(addDays(COVERAGE.from ?? fromKey, -30), ALL_DAYS)) {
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
      const gap = g ? daysApart(g[g.length - 1].start, e.start) : Infinity;
      // discipline diverse a più di qualche giorno di distanza (ritmica e artistica) sono due eventi distinti
      const lastBase = g ? [...g].reverse().map(baseTitle).find(Boolean) : null;
      const base = baseTitle(e);
      const otherDiscipline = !!base && !!lastBase && base !== lastBase && gap > 4;
      // inizio e finale dello stesso torneo lungo (Coppa del Mondo di cricket: 7 settimane)
      const sameTournament = !!base && base === lastBase && gap <= 60;
      if (g && (gap <= GAP_DAYS || sameTournament) && !otherDiscipline) g.push(e);
      else groups.push([e]);
    }
    // partite rimaste in coda a una disciplina (Divisione I) ma vicine al torneo che segue: vanno con quello
    for (let i = 0; i + 1 < groups.length; i++) {
      const g = groups[i];
      let cut = g.length;
      while (cut > 0 && !baseTitle(g[cut - 1])) cut--;
      if (cut === 0 || cut === g.length) continue;
      const next = groups[i + 1];
      if (baseTitle(next[0]) && daysApart(g[cut].start, next[0].start) <= GAP_DAYS) groups[i + 1] = [...g.splice(cut), ...next];
    }
    for (const g of groups) {
      const from = dayKey(new Date(g[0].start));
      const to = dayKey(new Date(g[g.length - 1].start));
      if (to < fromKey || from > until) continue; // già concluso o troppo lontano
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
  return allBigEvents().map((b) => b.slug);
}

let everything: BigEvent[] | null = null;
/** Tutti i grandi eventi del calendario, senza dipendere dall'ora corrente (i dati sono fissi: si calcolano una volta). */
export function allBigEvents(): BigEvent[] {
  return (everything ??= bigEvents(addDays(COVERAGE.from ?? "2026-12-01", -30), ALL_DAYS));
}

/** Il grande evento di cui fa parte una gara, se c'è. */
export function bigEventOf(eventId: string): BigEvent | undefined {
  return allBigEvents().find((b) => b.events.some((e) => e.id === eventId));
}

/** Ricerca senza dipendere dall'ora corrente (per metadati e pagine statiche). */
export function findBigEvent(slug: string): BigEvent | undefined {
  const all = allBigEvents();
  // un vecchio link senza data ("cross-europei") porta alla prima edizione in calendario
  return all.find((b) => b.slug === slug) ?? all.find((b) => b.competitionId === slug);
}
