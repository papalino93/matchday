import type { SportEvent } from "./types";
import { sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { ATHLETE_BY_ID, TEAM_BY_ID } from "@/data/entities";
import { addDays, dayKey, hhmm } from "./time";

/** Durata indicativa per sport, in minuti. */
const DURATION: Record<string, number> = {
  calcio: 115, basket: 120, volley: 120, rugby: 110, pallanuoto: 90, tennis: 150,
  f1: 120, motogp: 60, ciclismo: 300, "sci-alpino": 120, biathlon: 60, "sci-fondo": 120,
  atletica: 120, nuoto: 120,
};
export function durationMin(e: SportEvent): number {
  return DURATION[e.sportId] ?? 120;
}

export type Status = "upcoming" | "live" | "finished";
export function statusOf(e: SportEvent, now: number): Status {
  if (e.timeTbd) {
    // senza orario: "concluso" solo a giornata finita
    const end = new Date(e.start).getTime() + 12 * 3600000;
    return now >= end ? "finished" : "upcoming";
  }
  const s = new Date(e.start).getTime();
  if (now < s) return "upcoming";
  if (now < s + durationMin(e) * 60000) return "live";
  return "finished";
}

export function teamName(id?: string) {
  return id ? (TEAM_BY_ID[id]?.name ?? id) : undefined;
}

export function athletesOf(e: SportEvent) {
  return (e.athleteIds ?? []).map((id) => ATHLETE_BY_ID[id]).filter(Boolean);
}

export function eventLabel(e: SportEvent): string {
  const c = competitionOf(e.competitionId);
  return `${sportOf(e.sportId).name} · ${c.short ?? c.name}`;
}

/** Testo per calendari e notifiche. */
export function eventSummary(e: SportEvent): string {
  return `${sportOf(e.sportId).emoji} ${headTitle(e)}`;
}

export function eventDetails(e: SportEvent, withText = true): string {
  const c = competitionOf(e.competitionId);
  const parts = [`${sportOf(e.sportId).name} · ${c.name}${e.phase ? ` · ${e.phase}` : ""}`];
  if (e.tv.length) parts.push(`TV: ${e.tv.map((t) => t.name).join(", ")}`);
  if (withText && e.description) parts.push(e.description);
  return parts.join("\n");
}

export function googleCalendarUrl(e: SportEvent, origin: string): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const s = new Date(e.start);
  const end = new Date(s.getTime() + durationMin(e) * 60000);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: eventSummary(e) + (e.timeTbd ? " (orario da definire)" : ""),
    // senza orario ufficiale: evento di tutto il giorno, come nel file .ics
    dates: e.timeTbd
      ? `${dayKey(s).replace(/-/g, "")}/${addDays(dayKey(s), 1).replace(/-/g, "")}`
      : `${fmt(s)}/${fmt(end)}`,
    details: `${eventDetails(e)}\n\n${origin}/evento/${encodeURIComponent(e.id)}`,
    location: e.venue ?? "",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Orario da mostrare: "20:45" oppure "da definire". */
export function timeLabel(e: SportEvent, short = false): string {
  if (e.timeTbd) return short ? "—" : "Orario da definire";
  return hhmm(e.start);
}

export function dateNote(e: SportEvent): string | null {
  if (e.dateApprox) return "Data indicativa: si gioca nel weekend del turno, giorno e ora da definire";
  if (e.timeTbd) return "Gli organizzatori non l'hanno ancora comunicato: lo aggiorniamo appena è ufficiale.";
  return null;
}

/**
 * Il nome dell'evento da usare nel titolo: "Slalom maschile" da solo non dice di che gara si parla,
 * quindi se il titolo non nomina la competizione la mettiamo davanti ("Tour de Ski · Sprint…").
 */
export function headTitle(e: SportEvent): string {
  // partite e titoli già composti («Australian Open · finale singolare maschile») si spiegano da soli
  if ((e.homeId && e.awayId) || e.title.includes(" · ")) return e.title;
  const c = competitionOf(e.competitionId);
  const words = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const inTitle = new Set(words(e.title));
  const named = [...words(c.name), ...words(c.short ?? ""), ...words(sportOf(e.sportId).name)].some((w) => inTitle.has(w) && !["del", "della", "coppa", "mondo"].includes(w));
  // "Tour de Ski" o "United Cup" bastano; per "Coppa del Mondo di slittino" è più chiaro lo sport
  return named ? e.title : `${c.name.length <= 22 ? c.name : sportOf(e.sportId).name} · ${e.title}`;
}
