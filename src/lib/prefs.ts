import type { SportEvent, Tier } from "./types";
import { competitionOf } from "@/data/competitions";
import { TEAM_BY_ID } from "@/data/entities";
import { hotReason } from "./hot";
import { followedPersonFor } from "./people";

export type Level = "always" | "big" | "never";

export interface SportPref {
  level: Level;
  /** Per "big": fascia minima mostrata (2 = ★★ e oltre, 3 = solo ★★★). */
  minTier: 2 | 3;
  /** Mostra solo eventi con italiani in gara. */
  italiansOnly: boolean;
}

export interface Prefs {
  version: number;
  sports: Record<string, SportPref>;
  /** Competizioni aggiunte o tolte a mano. */
  competitions: Record<string, "include" | "exclude">;
  teams: string[];
  athletes: string[];
  favCompetitions: string[];
  /** Segui tutte le nazionali italiane, in ogni sport. */
  italyNational: boolean;
  /** Includi le nazionali giovanili (Under 21, U19, U17…). */
  italyYouth: boolean;
  /** Mostra tra i propri eventi le gare che assegnano posti per LA 2028. */
  laQualifiers: boolean;
  /** Momenti caldi: italiani in finale, in testa alla classifica… anche negli sport seguiti solo per i grandi eventi. */
  hotMoments: boolean;
  /** Nel weekend mostra tutti gli sport. */
  weekendAll: boolean;
  /** Nascondi i risultati finché non li apri. */
  noSpoiler: boolean;
  /** Eventi con promemoria attivo. */
  reminders: string[];
  /** Eventi di cui l'utente ha scelto di vedere il risultato. */
  revealed: string[];
  /** Minuti di anticipo per i promemoria del calendario. */
  reminderMinutes: number;
  /** Aggiornamenti in diretta (sci, scherma) per gli eventi di cui ricevi il promemoria. */
  liveAlerts: boolean;
  onboarded: boolean;
}

/** Sport che di default si vedono dai grandi eventi ★★ in su. */
const POPULAR = new Set([
  "calcio", "tennis", "f1", "motogp", "ciclismo", "basket", "volley", "sci-alpino", "rugby",
  "atletica", "nuoto", "biathlon",
]);

export const DEFAULT_SPORT_PREF: SportPref = { level: "big", minTier: 3, italiansOnly: false };

export function defaultSportPref(sportId: string): SportPref {
  return POPULAR.has(sportId)
    ? { level: "big", minTier: 2, italiansOnly: false }
    : { ...DEFAULT_SPORT_PREF };
}

export function defaultPrefs(): Prefs {
  return {
    version: 2,
    sports: {},
    competitions: {},
    teams: [],
    athletes: [],
    favCompetitions: [],
    italyNational: true,
    italyYouth: false,
    laQualifiers: false,
    hotMoments: true,
    weekendAll: true,
    noSpoiler: false,
    reminders: [],
    revealed: [],
    reminderMinutes: 15,
    liveAlerts: true,
    onboarded: false,
  };
}

export function sportPref(p: Prefs, sportId: string): SportPref {
  return p.sports[sportId] ?? defaultSportPref(sportId);
}

export function eventTier(e: SportEvent): Tier {
  return e.tier ?? competitionOf(e.competitionId).tier;
}

export type MatchReason =
  | "team"
  | "athlete"
  | "competition"
  | "italy"
  | "laqual"
  | "hot"
  | "reminder"
  | "included"
  | "always"
  | "big";

/** Perché un evento è "tuo". null = non rientra nelle preferenze. */
export function matchReason(p: Prefs, e: SportEvent): MatchReason | null {
  if (e.homeId && p.teams.includes(e.homeId)) return "team";
  if (e.awayId && p.teams.includes(e.awayId)) return "team";
  if (p.teams.some((id) => TEAM_BY_ID[id]?.allEvents && TEAM_BY_ID[id].sportId === e.sportId)) return "team";
  if (e.athleteIds?.some((a) => p.athletes.includes(a))) return "athlete";
  if (followedPersonFor(p.athletes, e)) return "athlete";
  if (p.favCompetitions.includes(e.competitionId)) return "competition";
  if (p.reminders.includes(e.id)) return "reminder";
  if (p.italyNational && isItalyNational(e) && (p.italyYouth || !isYouthEvent(e))) return "italy";

  const override = p.competitions[e.competitionId];
  if (override === "exclude") return null;
  const sp = sportPref(p, e.sportId);
  if (p.hotMoments !== false && sp.level !== "never" && hotReason(e)) return "hot";
  if (p.laQualifiers && e.laQual) return "laqual";

  if (override === "include") {
    if (sp.italiansOnly && !e.italians) return null;
    return "included";
  }
  if (sp.level === "never") return null;
  if (sp.italiansOnly && !e.italians) return null;
  // giovanili (Primavera, Under, juniores…) e squadre di club femminili negli sport di squadra:
  // solo se li scegli tu (squadra, competizione) o se diventano un momento caldo
  if (isYouthEvent(e)) return null;
  if (isWomenTeamEvent(e)) return null;
  if (sp.level === "always") return "always";
  return eventTier(e) >= sp.minTier ? "big" : null;
}

export function isItalyNational(e: SportEvent): boolean {
  if (e.italyNational) return true;
  return [e.homeId, e.awayId].some((id) => id && TEAM_BY_ID[id]?.italyNational);
}

const YOUTH_RE = /(^|-)(u1\d|u2\d|under|junior|juniores|giovanil|primavera)/;
const YOUTH_TITLE_RE = /\b(u ?1\d|u ?2[0-3]|under[ -]?\d\d|junior|juniores|juniors|allievi|giovanil\w*|primavera)\b/i;
export function isYouthEvent(e: SportEvent): boolean {
  if ([e.homeId, e.awayId].some((id) => id && TEAM_BY_ID[id]?.category === "giovanile")) return true;
  return YOUTH_RE.test(e.competitionId) || YOUTH_TITLE_RE.test(e.title) || (!!e.phase && YOUTH_TITLE_RE.test(e.phase));
}

/** Sport di squadra in cui il femminile si vede solo se lo scegli (squadra o competizione). */
const WOMEN_OPT_IN = new Set(["calcio", "basket", "calcio-a5", "pallanuoto", "hockey-ghiaccio", "football-americano"]);
const WOMEN_RE = /(^|-)(femminile|women|donne|wsl|nwsl|liga-f)(-|$)/;
/** Competizione che non entra mai da sola (giovanili; femminile negli sport di squadra). */
export function isOptInCompetition(compId: string, sportId?: string): boolean {
  return YOUTH_RE.test(compId) || (!!sportId && WOMEN_OPT_IN.has(sportId) && WOMEN_RE.test(compId));
}

export function isWomenTeamEvent(e: SportEvent): boolean {
  if (!WOMEN_OPT_IN.has(e.sportId)) return false;
  if ([e.homeId, e.awayId].some((id) => id && TEAM_BY_ID[id]?.category === "femminile")) return true;
  return WOMEN_RE.test(e.competitionId) || /\b(femminile|women)\b/i.test(e.title);
}

export function isFavorite(p: Prefs, e: SportEvent): boolean {
  const r = matchReason(p, e);
  return r === "team" || r === "athlete" || r === "competition";
}

/* ---------- Serializzazione compatta per il link del calendario ---------- */

interface CompactPrefs {
  s?: Record<string, [0 | 1 | 2, 2 | 3, 0 | 1]>;
  c?: Record<string, 0 | 1>;
  t?: string[];
  a?: string[];
  fc?: string[];
  i?: 0 | 1;
  y?: 0 | 1;
  q?: 1;
  h?: 0;
  r?: string[];
  m?: number;
}

const LEVELS: Level[] = ["always", "big", "never"];

export function compactPrefs(p: Prefs): CompactPrefs {
  const out: CompactPrefs = {};
  const s = Object.entries(p.sports);
  if (s.length)
    out.s = Object.fromEntries(
      s.map(([k, v]) => [k, [LEVELS.indexOf(v.level) as 0 | 1 | 2, v.minTier, v.italiansOnly ? 1 : 0]]),
    );
  const c = Object.entries(p.competitions);
  if (c.length) out.c = Object.fromEntries(c.map(([k, v]) => [k, v === "include" ? 1 : 0]));
  if (p.teams.length) out.t = p.teams;
  if (p.athletes.length) out.a = p.athletes;
  if (p.favCompetitions.length) out.fc = p.favCompetitions;
  if (!p.italyNational) out.i = 0;
  if (p.italyYouth) out.y = 1;
  if (p.laQualifiers) out.q = 1;
  if (p.hotMoments === false) out.h = 0;
  if (p.reminders.length) out.r = p.reminders;
  if (p.reminderMinutes !== 15) out.m = p.reminderMinutes;
  return out;
}

export function expandPrefs(cp: CompactPrefs): Prefs {
  const p = defaultPrefs();
  if (cp.s)
    for (const [k, [l, t, it]] of Object.entries(cp.s))
      p.sports[k] = { level: LEVELS[l] ?? "big", minTier: t === 2 ? 2 : 3, italiansOnly: it === 1 };
  if (cp.c) for (const [k, v] of Object.entries(cp.c)) p.competitions[k] = v ? "include" : "exclude";
  p.teams = cp.t ?? [];
  p.athletes = cp.a ?? [];
  p.favCompetitions = cp.fc ?? [];
  p.italyNational = cp.i !== 0;
  p.italyYouth = cp.y === 1;
  p.laQualifiers = cp.q === 1;
  p.hotMoments = cp.h !== 0;
  p.reminders = cp.r ?? [];
  p.reminderMinutes = typeof cp.m === "number" ? cp.m : 15;
  return p;
}

function b64urlEncode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s: string): string {
  const b = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "===".slice((b.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
}

/** Squadre unificate nel catalogo: chi seguiva il vecchio id continua a seguirle. */
const RENAMED_TEAMS: Record<string, string> = {
  "fiorentina-women": "fiorentina-femminile",
  "como-1907": "como",
  "como-1907-women": "como-women",
};

export function fixRenamedIds(p: Prefs): Prefs {
  // v2: le nazionali giovanili non sono più incluse di default (solo se le attivi tu)
  if ((p.version ?? 1) < 2) p = { ...p, version: 2, italyYouth: false };
  if (!Array.isArray(p.teams) || !p.teams.some((id) => id in RENAMED_TEAMS)) return p;
  return { ...p, teams: [...new Set(p.teams.map((id) => RENAMED_TEAMS[id] ?? id))] };
}

export function encodePrefs(p: Prefs): string {
  return b64urlEncode(JSON.stringify(compactPrefs(p)));
}

export function decodePrefs(s: string | null): Prefs {
  if (!s) return defaultPrefs();
  try {
    return expandPrefs(JSON.parse(b64urlDecode(s)));
  } catch {
    return defaultPrefs();
  }
}
