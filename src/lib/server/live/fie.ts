import "server-only";
import type { SportEvent } from "@/lib/types";
import { titleCase } from "./fis";

/**
 * Tabelloni della Federazione internazionale di scherma (fie.org). Dati pubblici del sito, senza chiave;
 * la FIE li tiene in cache 5 minuti, quindi leggerli più spesso non serve. Solo per gli avvisi.
 */

const UA = { "user-agent": "matchday (avvisi personali, una lettura ogni 10 minuti)", accept: "application/json" };

export type Weapon = "F" | "E" | "S";
export const WEAPON_NAME: Record<Weapon, string> = { F: "Fioretto", E: "Spada", S: "Sciabola" };

export interface FieComp { season: number; competitionId: number; startDate: string; endDate: string; weapon: Weapon; gender: "M" | "F"; location: string }
export interface Fencer { name: string; nat: string; score: number | null; winner: boolean }
export interface Bout { a: Fencer; b: Fencer; bye: boolean; done: boolean }
/** Turni del tabellone principale, dal più largo alla finale: size 64, 32, … 2. */
export interface Round { size: number; bouts: Bout[]; done: boolean }

export function weaponOf(e: SportEvent): { weapon: Weapon; gender: "M" | "F" | null } | null {
  if (e.sportId !== "scherma") return null;
  const t = e.title.toLowerCase();
  if (/squadre/.test(t)) return null;
  const weapon: Weapon | null = /fioretto/.test(t) ? "F" : /spada/.test(t) ? "E" : /sciabola/.test(t) ? "S" : null;
  if (!weapon) return null;
  const f = /femminil/.test(t);
  const m = /maschil/.test(t);
  return { weapon, gender: f && !m ? "F" : m && !f ? "M" : null };
}

/** Le gare individuali assolute FIE che si svolgono nei giorni dell'evento, per arma e sesso. */
export async function fieCompsFor(e: SportEvent): Promise<FieComp[]> {
  const w = weaponOf(e);
  if (!w) return [];
  const res = await fetch("https://fie.org/api/fie/competitions?page=1&pageSize=100", { headers: UA, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];
  const j = (await res.json()) as { items?: (FieComp & { type: string; category: string })[] };
  const day = e.start.slice(0, 10);
  const lo = new Date(new Date(day).getTime() - 86400000).toISOString().slice(0, 10);
  const hi = new Date(new Date(day).getTime() + 4 * 86400000).toISOString().slice(0, 10);
  return (j.items ?? []).filter(
    (c) => c.type === "I" && c.category === "S" && c.weapon === w.weapon && (!w.gender || c.gender === w.gender) && c.endDate >= lo && c.startDate <= hi,
  );
}

type RawFencer = { name: string; nationality: string; isWinner: boolean; score: number | null };
type RawBout = { fencer1: RawFencer; fencer2: RawFencer; isBye?: boolean };

/** Il tabellone principale, turno per turno. */
export async function fieRounds(c: FieComp): Promise<Round[]> {
  const res = await fetch(`https://fie.org/api/fie/competition/${c.season}/${c.competitionId}/results/tableau`, { headers: UA, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];
  const j = (await res.json()) as { tableau?: { suiteTableId: string; rounds: Record<string, RawBout[]> }[] };
  const rounds = new Map<number, { suite: string; bouts: Bout[] }>();
  for (const suite of j.tableau ?? []) {
    for (const [k, list] of Object.entries(suite.rounds ?? {})) {
      const size = Number(k.replace(/^\D+/, ""));
      if (!size || !Array.isArray(list)) continue;
      const bouts = list.map((x): Bout => {
        const f = (r: RawFencer): Fencer => ({ name: fencerName(r.name), nat: r.nationality ?? "", score: r.score ?? null, winner: !!r.isWinner });
        const a = f(x.fencer1);
        const b = f(x.fencer2);
        const bye = !!x.isBye || !x.fencer1?.name || !x.fencer2?.name || /^BYE$/i.test(x.fencer1.name) || /^BYE$/i.test(x.fencer2.name);
        return { a, b, bye, done: bye || a.winner || b.winner };
      });
      // A64 e B64: il tabellone principale è la suite successiva (B), quella che arriva alla finale
      const prev = rounds.get(size);
      if (!prev || suite.suiteTableId > prev.suite) rounds.set(size, { suite: suite.suiteTableId, bouts });
    }
  }
  return [...rounds.entries()]
    .sort((x, y) => y[0] - x[0])
    .map(([size, { bouts }]) => ({ size, bouts, done: bouts.length > 0 && bouts.every((b) => b.done) }));
}

/** «VOLPI Alice» → «Alice Volpi». */
export function fencerName(raw: string): string {
  const parts = String(raw ?? "").trim().split(/\s+/);
  const last = parts.filter((p) => p === p.toUpperCase() && /\p{L}/u.test(p));
  const first = parts.filter((p) => !(p === p.toUpperCase() && /\p{L}/u.test(p)));
  return [...first, titleCase(last.join(" "))].filter(Boolean).join(" ");
}

export const ROUND_NAME: Record<number, string> = { 64: "trentaduesimi", 32: "sedicesimi", 16: "ottavi", 8: "quarti", 4: "semifinali", 2: "finale" };
