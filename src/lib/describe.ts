import type { SportEvent } from "./types";
import { sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { eventTier, type Prefs, matchReason } from "./prefs";
import { longDate } from "./time";
import { timeLabel } from "./events";

/** Peso per scegliere l'evento principale della giornata. */
export function weight(p: Prefs, e: SportEvent): number {
  const r = matchReason(p, e);
  let w = eventTier(e) * 10;
  if (r === "team" || r === "athlete") w += 100;
  else if (r === "competition" || r === "italy") w += 60;
  else if (r) w += 20;
  if (e.italians) w += 5;
  if (isFinal(e)) w += e.italians || r === "italy" ? 40 : 15;
  return w;
}

/** Finale vera (non semifinale, quarti, ottavi o finale per il 3° posto). */
export function isFinal(e: SportEvent): boolean {
  const ph = (e.phase ?? "").toLowerCase();
  return /(^|[\s·–-])finale?\b/.test(ph) && !/semifinal|quarti|ottavi|3°|terzo|grand prix/.test(ph);
}

export function pickHighlight(p: Prefs, events: SportEvent[]): SportEvent | undefined {
  return [...events].sort((a, b) => weight(p, b) - weight(p, a) || a.start.localeCompare(b.start))[0];
}

function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

const sportPhrase = (e: SportEvent) => {
  const s = sportOf(e.sportId).name.toLowerCase();
  return `${s} (${competitionOf(e.competitionId).short ?? competitionOf(e.competitionId).name})`;
};

/** Titolo e testo "La giornata", generati dagli eventi scelti. */
export function describeDay(
  key: string,
  mine: SportEvent[],
  all: SportEvent[],
  p: Prefs,
): { headline: string; text: string } {
  if (!all.length) {
    return {
      headline: "Giornata di riposo.",
      text: `${longDate(key)} non ci sono eventi in calendario. Un buon momento per sistemare le tue preferenze o guardare cosa arriva nei prossimi giorni.`,
    };
  }
  if (!mine.length) {
    const sports = [...new Set(all.map((e) => sportOf(e.sportId).name.toLowerCase()))].slice(0, 4);
    return {
      headline: "Niente di tuo, ma lo sport non si ferma.",
      text: `Tra i tuoi sport e preferiti oggi non c'è nulla. In calendario però ci sono ${all.length} eventi: ${list(sports)}. Li trovi qui sotto.`,
    };
  }
  const top = pickHighlight(p, mine)!;
  const first = mine[0];
  const last = mine[mine.length - 1];
  const sports = [...new Set(mine.map((e) => sportOf(e.sportId).name.toLowerCase()))];
  const italians = mine.filter((e) => e.italians).length;

  const headline =
    mine.length === 1
      ? `${top.title}, ${top.timeTbd ? "(orario da definire)" : `alle ${timeLabel(top)}`}.`
      : `${top.title} e altri ${mine.length - 1} eventi per te.`;

  const parts: string[] = [];
  parts.push(
    mine.length === 1
      ? `Un solo appuntamento oggi: ${top.title}, ${sportPhrase(top)}.`
      : `${mine.length} appuntamenti tra ${list(sports)}.`,
  );
  if (mine.length > 1) {
    parts.push(
      `Si comincia alle ${timeLabel(first)} con ${first.title}${first.id === last.id ? "" : ` e si chiude alle ${timeLabel(last)} con ${last.title}`}.`,
    );
    if (top.id !== first.id && top.id !== last.id)
      parts.push(`Il momento clou: ${top.title} ${top.timeTbd ? "(orario da definire)" : `alle ${timeLabel(top)}`}.`);
  }
  if (italians && sports.length > 1) parts.push(`Italiani in gara in ${italians} eventi su ${mine.length}.`);
  if (top.description && mine.length === 1) parts.push(top.description);
  return { headline, text: parts.join(" ") };
}
