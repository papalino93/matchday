/**
 * Sorgente unica degli eventi. Se data/events.json contiene eventi reali
 * (raccolti dalle fonti e aggiornati ogni giorno) usa quelli, altrimenti
 * ricade sul palinsesto dimostrativo.
 */
import type { SportEvent } from "@/lib/types";
import { addDays, dayKey } from "@/lib/time";
import real from "../../data/events.json";
import * as demo from "./demo";

type RawEvent = Omit<SportEvent, "sources"> & { src?: number[] };
const SOURCES = (real as unknown as { sources?: SportEvent["sources"] }).sources ?? [];
const REAL: SportEvent[] = (real.events as unknown as RawEvent[]).map(({ src, ...e }) =>
  src ? { ...e, sources: src.map((i) => SOURCES![i]).filter(Boolean) } : e,
);
export const USING_DEMO = REAL.length === 0;
export const DATA_UPDATED_AT: string | null = real.generatedAt;

const byDay = new Map<string, SportEvent[]>();
if (!USING_DEMO) {
  for (const e of [...REAL].sort((a, b) => a.start.localeCompare(b.start))) {
    const k = dayKey(new Date(e.start));
    const list = byDay.get(k) ?? [];
    list.push(e);
    byDay.set(k, list);
  }
}

export function eventsOfDay(key: string): SportEvent[] {
  return USING_DEMO ? demo.eventsOfDay(key) : (byDay.get(key) ?? []);
}

export function eventsInRange(from: string, days: number): SportEvent[] {
  const out: SportEvent[] = [];
  for (let i = 0; i < days; i++) out.push(...eventsOfDay(addDays(from, i)));
  return out;
}

export function eventById(id: string): SportEvent | undefined {
  if (USING_DEMO) return demo.eventById(id);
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
