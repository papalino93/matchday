import type { SportEvent } from "./types";
import { sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { eventTier, isYouthEvent, type Prefs, matchReason } from "./prefs";
import { longDate } from "./time";
import { hotReason } from "./hot";
import { statusOf, timeLabel } from "./events";

const PRIORITY_SPORTS = new Set(["calcio", "tennis", "f1", "motogp", "sci-alpino", "ciclismo"]);

/** Peso per scegliere l'evento principale della giornata. */
export function weight(p: Prefs, e: SportEvent): number {
  const r = matchReason(p, e);
  let w = eventTier(e) * 10;
  if (r === "team" || r === "athlete") w += 100;
  else if (r === "competition" || r === "italy") w += 60;
  else if (r) w += 20;
  if (e.italians) w += 5;
  // a parità di condizioni contano di più gli sport più seguiti in Italia
  if (PRIORITY_SPORTS.has(e.sportId)) w += 12;
  if (e.laQual) w += 8;
  if (hotReason(e)) w += 30;
  // una partita di campionato giovanile non è mai il momento clou della giornata
  if (isYouthEvent(e) && !hotReason(e)) w -= 40;
  if (isFinal(e)) w += e.italians || r === "italy" ? 40 : 15;
  return w;
}

/** Finale vera (non semifinale, quarti, ottavi o finale per il 3° posto). */
export function isFinal(e: SportEvent): boolean {
  const ph = (e.phase ?? "").toLowerCase();
  return /(^|[\s·–-])finale?\b/.test(ph) && !/semifinal|quarti|ottavi|3°|terzo|grand prix/.test(ph);
}

/**
 * L'evento da mettere in evidenza. Con `now`, prima ciò che è in corso o deve ancora iniziare:
 * a sera non ha senso mettere in primo piano una partita finita mentre un'altra si sta giocando.
 */
export function pickHighlight(p: Prefs, events: SportEvent[], now?: number): SportEvent | undefined {
  const byWeight = (list: SportEvent[]) =>
    [...list].sort((a, b) => weight(p, b) - weight(p, a) || a.start.localeCompare(b.start))[0];
  if (now === undefined) return byWeight(events);
  const open = events.filter((e) => statusOf(e, now) !== "finished");
  return byWeight(open.length ? open : events);
}

function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

const sportPhrase = (e: SportEvent) => {
  const s = sportOf(e.sportId).name.toLowerCase();
  return `${s} (${competitionOf(e.competitionId).short ?? competitionOf(e.competitionId).name})`;
};

/**
 * Il nome dell'evento da usare nel titolo: "Slalom maschile" da solo non dice di che gara si parla,
 * quindi se il titolo non nomina la competizione la mettiamo davanti ("Tour de Ski · Sprint…").
 */
export function headTitle(e: SportEvent): string {
  if (e.homeId && e.awayId) return e.title;
  const c = competitionOf(e.competitionId);
  const words = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const inTitle = new Set(words(e.title));
  const named = [...words(c.name), ...words(c.short ?? ""), ...words(sportOf(e.sportId).name)].some((w) => inTitle.has(w) && !["del", "della", "coppa", "mondo"].includes(w));
  // "Tour de Ski" o "United Cup" bastano; per "Coppa del Mondo di slittino" è più chiaro lo sport
  return named ? e.title : `${c.name.length <= 22 ? c.name : sportOf(e.sportId).name} · ${e.title}`;
}

/** Titolo e testo "La giornata", generati dagli eventi scelti. */
export function describeDay(
  key: string,
  mine: SportEvent[],
  all: SportEvent[],
  p: Prefs,
  today?: string,
  now?: number,
): { headline: string; text: string } {
  const when = key === today ? "oggi" : longDate(key).toLowerCase();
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
      text: `Tra i tuoi sport e preferiti ${when} non c'è nulla. In calendario però ${all.length === 1 ? "c'è un evento" : `ci sono ${all.length} eventi`}: ${list(sports)}. ${all.length === 1 ? "Lo trovi" : "Li trovi"} qui sotto.`,
    };
  }
  // come la card in evidenza: a giornata iniziata conta ciò che è in corso o deve ancora iniziare
  const top = pickHighlight(p, mine, key === today ? now : undefined)!;
  // per "si comincia… si chiude…" contano solo gli eventi con l'orario
  const timed = mine.filter((e) => !e.timeTbd);
  const first = timed[0];
  const last = timed[timed.length - 1];
  const sports = [...new Set(mine.map((e) => sportOf(e.sportId).name.toLowerCase()))];
  const italians = mine.filter((e) => e.italians).length;

  const headline =
    mine.length === 1
      ? `${headTitle(top)}${top.timeTbd ? " (orario da definire)" : `, alle ${timeLabel(top)}`}.`
      : mine.length === 2
        ? `${headTitle(top)} e un altro evento per te.`
        : `${headTitle(top)} e altri ${mine.length - 1} eventi per te.`;

  const parts: string[] = [];
  parts.push(
    mine.length === 1
      ? `Un solo appuntamento ${when}: ${top.title}, ${sportPhrase(top)}.`
      : sports.length === 1
        ? `${mine.length} appuntamenti di ${sports[0]}.`
        : `${mine.length} appuntamenti tra ${list(sports)}.`,
  );
  if (timed.length > 1) {
    parts.push(
      `Si comincia alle ${timeLabel(first)} con ${first.title}${first.id === last.id ? "" : ` e si chiude alle ${timeLabel(last)} con ${last.title}`}.`,
    );
    if (top.id !== first.id && top.id !== last.id)
      parts.push(`Il momento clou: ${top.title} ${top.timeTbd ? "(orario da definire)" : `alle ${timeLabel(top)}`}.`);
  }
  if (italians && sports.length > 1)
    parts.push(italians === mine.length ? "Italiani in gara in tutti." : `Italiani in gara in ${italians === 1 ? "un evento" : `${italians} eventi`} su ${mine.length}.`);
  // il testo di una gara finita può contenere il risultato: col no-spoiler resta fuori
  const spoiler = p.noSpoiler && !p.revealed.includes(top.id) && statusOf(top, now ?? Date.now()) === "finished";
  if (top.description && mine.length === 1 && !spoiler) parts.push(top.description);
  // a giornata iniziata: cosa succede adesso
  if (key === today && now !== undefined && mine.length > 1) {
    const live = mine.filter((e) => statusOf(e, now) === "live");
    const next = mine.find((e) => statusOf(e, now) === "upcoming" && !e.timeTbd);
    const started = mine.some((e) => statusOf(e, now) !== "upcoming");
    if (live.length) parts.push(`In corso adesso: ${list(live.slice(0, 2).map((e) => e.title))}${live.length > 2 ? ` e altri ${live.length - 2}` : ""}.`);
    else if (started && next) parts.push(`Il prossimo: ${next.title} alle ${timeLabel(next)}.`);
    else if (started && !mine.some((e) => statusOf(e, now) !== "finished")) parts.push("Per oggi è tutto: risultati e programma restano qui sotto.");
  }
  return { headline, text: parts.join(" ") };
}
