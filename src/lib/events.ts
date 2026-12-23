import type { SportEvent } from "./types";
import { sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { ATHLETE_BY_ID, TEAM_BY_ID } from "@/data/entities";
import { addDays, dayKey, hhmm } from "./time";

/** Durata indicativa per sport, in minuti: serve solo a capire se un evento è in corso. */
const DURATION: Record<string, number> = {
  calcio: 115, basket: 120, volley: 120, rugby: 110, pallanuoto: 90, tennis: 150,
  f1: 120, motogp: 60, ciclismo: 300, "sci-alpino": 120, biathlon: 60, "sci-fondo": 120,
  atletica: 120, nuoto: 120,
};
export function durationMin(e: SportEvent): number {
  if (e.end && !e.timeTbd) return Math.max(1, (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60000);
  return expectedDuration(e)?.min ?? DURATION[e.sportId] ?? 120;
}

export interface Expected {
  min: number;
  /** Da dove viene la stima, in breve: si mostra accanto all'orario di fine. */
  note: string;
}

/**
 * Durata tipica di una gara, solo dove c'è una fonte: regolamenti, medie pubblicate, programmi ufficiali
 * (FIS 2025/26 «Starting Times», IFAB, World Rugby, FIA, motogp.com, VNL FIVB, nflverse, Hockey-Reference…).
 * Senza fonte (es. basket LBA ed Eurolega, pallamano, hockey IIHF, tennis) niente stima: meglio nulla che a caso.
 */
export function expectedDuration(e: SportEvent): Expected | null {
  if (e.timeTbd || e.dateApprox) return null;
  const t = `${e.title} ${e.phase ?? ""}`;
  const match = !!(e.homeId && e.awayId) || / – /.test(e.title);
  // due gare nello stesso evento (maschile e femminile): la finestra di una sola non basta
  const both = /maschil\w* e femminil|femminil\w* e maschil/i.test(e.title);
  const x = (min: number, note: string): Expected => ({ min, note });
  switch (e.sportId) {
    case "calcio":
      // la media dei recuperi è quella della Serie A: per le altre competizioni lo diciamo
      return match
        ? x(112, e.competitionId === "serie-a" ? "90' + 15' di intervallo + recupero medio della Serie A (97' di gioco in totale)" : "90' + 15' di intervallo + recupero medio (97' di gioco in totale, dato della Serie A)")
        : null;
    case "basket":
      return match && e.competitionId === "nba" ? x(140, "durata media NBA 2024-25: 2h15' dalla palla a due") : null;
    case "volley":
      return match ? x(115, "durata media delle partite di VNL 2025 (FIVB): 1h54' uomini, 1h50' donne") : null;
    case "rugby":
      return match ? x(105, "durata media Super Rugby 2025: 1h44' con l'intervallo") : null;
    case "football-americano":
      return match ? x(190, "durata media NFL 2024-25: 3h04' dal calcio d'inizio") : null;
    case "f1":
      if (/qualifiche sprint|sprint qualifying|shootout/i.test(t)) return x(45, "Sprint Qualifying: 44' da regolamento FIA");
      if (/qualifiche/i.test(t)) return x(60, "Q1, Q2 e Q3 con le pause: 60' da regolamento FIA");
      if (/sprint/i.test(t)) return x(35, "Sprint: 30' di media per il vincitore (2024 e 2026), più il giro di formazione");
      if (/libere/i.test(t)) return x(60, "sessione di 60' da regolamento FIA");
      if (/gara/i.test(t)) return x(100, "Gran Premio: 1h31' di media per il vincitore nel 2025, più il giro di formazione");
      return null;
    case "motogp":
      if (/sprint/i.test(t)) return x(20, "Sprint: circa 20', metà distanza (motogp.com)");
      if (/gara/i.test(t)) return x(45, "gara: 40-45' (motogp.com)");
      if (/qualifiche/i.test(t)) return x(40, "Q1 e Q2 da 15' con la pausa (motogp.com)");
      return null;
    case "superbike":
      return /gara \d/i.test(t) ? x(40, "gara: circa 40' per 90-110 km") : null;
    case "sci-alpino":
      if (both || /al via|ultima giornata|combinata|parallel/i.test(t)) return null;
      // prima il superG: «Supergigante» contiene «gigante»
      if (/discesa|supergigante|super-g/i.test(t)) return x(120, "durata tipica della gara nei programmi FIS 2025/26");
      if (/slalom|gigante/i.test(t)) return x(240, "due manche: la seconda finisce di solito 4 ore dopo l'inizio della prima (programmi FIS)");
      return null;
    case "biathlon":
      if (both) return null;
      if (/single mixed/i.test(t)) return x(45, "finestra tipica della gara nei programmi IBU/FIS");
      if (/staffetta mista/i.test(t)) return x(75, "finestra tipica della gara nei programmi IBU/FIS");
      if (/staffetta/i.test(t)) return x(80, "finestra tipica della gara nei programmi IBU/FIS");
      if (/individuale/i.test(t)) return x(100, "finestra tipica della gara nei programmi IBU/FIS");
      if (/sprint/i.test(t)) return x(80, "finestra tipica della gara nei programmi IBU/FIS");
      if (/inseguimento|mass start/i.test(t)) return x(45, "finestra tipica della gara nei programmi IBU/FIS");
      return null;
    case "sci-fondo":
      if (both || /al via|ultima giornata|sprint|staffetta|50 km|individuale|heat/i.test(t)) return null;
      if (/skiathlon|inseguimento|(1[5-9]|20) km mass start/i.test(t)) return x(65, "finestra tipica della gara nei programmi FIS 2025/26");
      if (/10 km mass start/i.test(t)) return x(45, "finestra tipica della gara nei programmi FIS 2025/26");
      return null;
    case "salto":
      if (/squadre|qualific/i.test(t)) return null;
      if (/volo/i.test(t)) return x(100, "due serie: durata tipica nei programmi FIS 2025/26");
      if (/normale/i.test(t)) return x(90, "due serie: durata tipica nei programmi FIS 2025/26");
      if (/grande|trampolini/i.test(t)) return x(105, "due serie: durata tipica nei programmi FIS 2025/26");
      return null;
    case "bob":
      if (/a due femminile/i.test(t)) return x(120, "due manche: 2h01' ad Altenberg 2026 (risultati ufficiali)");
      if (/a due maschile/i.test(t)) return x(135, "due manche: 2h14' ad Altenberg 2026 (risultati ufficiali)");
      if (/a quattro/i.test(t)) return x(140, "due manche: 2h20' ad Altenberg 2026 (risultati ufficiali)");
      return null;
    case "freestyle":
    case "snowboard":
      if (/squadre|al via|ultima giornata/i.test(t)) return null;
      if (/halfpipe/i.test(t)) return x(120, "finali: finestra tipica nei programmi FIS 2025/26");
      if (/slopestyle/i.test(t)) return x(115, "finali: finestra tipica nei programmi FIS 2025/26");
      if (/parallel/i.test(t)) return x(85, "finali: finestra tipica nei programmi FIS 2025/26");
      if (/cross|gobbe|moguls|aerials|salti|big air/i.test(t)) return x(90, "finali: finestra tipica nei programmi FIS 2025/26");
      return null;
    default:
      return null;
  }
}

/** Fine prevista: dal programma ufficiale se c'è, altrimenti dalla durata tipica con la sua fonte. */
export function expectedEnd(e: SportEvent): { label: string; note: string; official: boolean } | null {
  if (e.timeTbd) return null;
  if (e.end) return { label: hhmm(e.end), note: e.endNote ?? "dal programma ufficiale", official: true };
  const d = expectedDuration(e);
  if (!d) return null;
  // arrotondata ai 5 minuti: è una stima
  const end = Math.round((new Date(e.start).getTime() + d.min * 60000) / 300000) * 300000;
  return { label: hhmm(new Date(end).toISOString()), note: d.note, official: false };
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
