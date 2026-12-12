import type { SportEvent } from "./types";
import { ATHLETE_BY_ID, TEAM_BY_ID } from "@/data/entities";

/**
 * Momenti caldi: un evento qualunque diventa importante per il contesto.
 * - `e.hot`: scritto dall'aggiornamento quotidiano dei dati quando succede qualcosa
 *   (es. "Ciccone in maglia rossa", "Italia in corsa per il titolo").
 * - Automatico: italiani in finale o in semifinale di una competizione non domestica
 *   (es. Cobolli in finale a un Masters 1000).
 */

const PHASE_FINAL = /(^|[\s·–(-])final[ei]?\b/i;
const PHASE_SEMI = /\bsemifinal[ei]?\b/i;
const NOT_DECISIVE = /quarti|ottavi|sedicesimi|turno|3°|terzo|qualificazion|grand prix|girone|gruppo|coppa del mondo|world cup|tour/i;

export type HotKind = "final" | "semi";

export function decisivePhase(e: SportEvent): HotKind | null {
  const ph = `${e.phase ?? ""}`;
  if (!ph || NOT_DECISIVE.test(ph)) return null;
  if (PHASE_SEMI.test(ph)) return "semi";
  if (PHASE_FINAL.test(ph)) return "final";
  return null;
}

function surname(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] ?? name;
}

/** Chi tiene alto il tricolore in questo evento, in poche parole. */
function italianSide(e: SportEvent): string | null {
  for (const id of [e.homeId, e.awayId]) {
    const t = id ? TEAM_BY_ID[id] : undefined;
    if (t?.italyNational) return t.name;
  }
  const names = (e.athleteIds ?? [])
    .map((id) => ATHLETE_BY_ID[id])
    .filter((a) => a?.italian)
    .map((a) => surname(a.name));
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return null;
}

/** Competizioni italiane: lì un italiano in finale c'è per forza. */
const DOMESTIC_COMP = /^(coppa-italia|supercoppa|serie-|lba|superlega|primavera|campionat[oi]-italian|a1-|a2-)/;

function domestic(e: SportEvent): boolean {
  if (DOMESTIC_COMP.test(e.competitionId)) return true;
  const ts = [e.homeId, e.awayId].map((id) => (id ? TEAM_BY_ID[id] : undefined));
  return ts.length === 2 && ts.every((t) => t && t.italian && !t.italyNational);
}

/** Perché oggi questo evento conta di più. null = niente di speciale. */
export function hotReason(e: SportEvent): string | null {
  if (e.hot) return e.hot;
  if (!e.italians || e.result) return null;
  if (["f1", "motogp", "superbike"].includes(e.sportId)) return null; // lì gli italiani ci sono sempre
  const kind = decisivePhase(e);
  if (!kind || domestic(e)) return null;
  const who = italianSide(e);
  // finalisti non ancora noti (squadre da definire, nessun atleta indicato): non è ancora un momento caldo
  if (!who && !e.homeId && !e.awayId && !e.athleteIds?.length) return null;
  const where = kind === "final" ? "in finale" : "in semifinale";
  if (who) return `${who} ${where}`;
  return kind === "final" ? "Italiani in finale" : "Italiani in semifinale";
}
