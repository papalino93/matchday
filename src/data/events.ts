/**
 * Sorgente unica degli eventi: data/events.json, generato da scripts/build-data.mjs
 * a partire dalle ricerche in data/raw (aggiornate ogni giorno).
 */
import type { SportEvent } from "@/lib/types";
import { addDays, dayKey } from "@/lib/time";
import real from "../../data/events.json";

type RawEvent = Omit<SportEvent, "sources"> & { src?: number[] };
const SOURCES = (real as unknown as { sources?: SportEvent["sources"] }).sources ?? [];
const REAL: SportEvent[] = (real.events as unknown as RawEvent[]).map(({ src, ...e }) =>
  src ? { ...e, sources: src.map((i) => SOURCES![i]).filter(Boolean) } : e,
);
export const DATA_UPDATED_AT: string | null = real.generatedAt;

const byDay = new Map<string, SportEvent[]>();
{
  for (const e of [...REAL].sort((a, b) => a.start.localeCompare(b.start))) {
    const k = dayKey(new Date(e.start));
    const list = byDay.get(k) ?? [];
    list.push(e);
    byDay.set(k, list);
  }
}

export function eventsOfDay(key: string): SportEvent[] {
  return byDay.get(key) ?? [];
}

export function eventsInRange(from: string, days: number): SportEvent[] {
  const out: SportEvent[] = [];
  for (let i = 0; i < days; i++) out.push(...eventsOfDay(addDays(from, i)));
  return out;
}

/** Tutti gli id, per pre-generare le pagine evento (HTML completo già per Google). */
export function allEventIds(): string[] {
  return REAL.map((e) => e.id);
}

export function eventById(id: string): SportEvent | undefined {
  return REAL.find((e) => e.id === id);
}

/** Primo e ultimo giorno coperti dai dati reali. */
export const COVERAGE: { from: string | null; to: string | null } = {
  from: real.from,
  to: real.to,
};

export interface DayNote {
  headline: string;
  text: string;
  sources?: { label: string; url: string }[];
}
const DAYS = (real as { days?: Record<string, DayNote> }).days ?? {};
/** Testo editoriale scritto per la giornata (dati reali), se presente. */
export function dayNote(key: string): DayNote | undefined {
  return DAYS[key];
}
