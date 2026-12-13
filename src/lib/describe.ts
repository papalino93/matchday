import type { SportEvent } from "./types";
import { sportInText, sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { eventTier, isYouthEvent, type Prefs, matchReason } from "./prefs";
import { longDate } from "./time";
import { hotReason } from "./hot";
import { headTitle, statusOf, timeLabel } from "./events";
import { COVERAGE } from "@/data/events";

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
  const lastItem = items[items.length - 1];
  // «e» eufonica: «Lazio – Roma ed Europei di cross»
  return `${items.slice(0, -1).join(", ")} ${/^[eE]/.test(lastItem) ? "ed" : "e"} ${lastItem}`;
}

/** «sci alpino (Coppa del Mondo)», ma «formula 1» e non «formula 1 (F1)». */
const sportPhrase = (e: SportEvent) => {
  const name = sportOf(e.sportId).name;
  const c = competitionOf(e.competitionId);
  const label = c.short === "CdM" ? "Coppa del Mondo" : (c.short ?? c.name);
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const initials = name.split(/\s+/).map((w) => (/^\d+$/.test(w) ? w : w[0])).join("");
  const same = norm(name).includes(norm(label)) || norm(label).includes(norm(name)) || norm(label) === norm(initials);
  return same ? sportInText(name) : `${sportInText(name)} (${label})`;
};

export { headTitle } from "./events";

/** Il titolo in una frase: «Slalom maschile (sci alpino)» invece di «Sci alpino · Slalom maschile». */
function proseTitle(e: SportEvent, withWhat = true): string {
  const h = headTitle(e);
  // in una frase il «·» stona: «MotoGP · Gran Premio del Qatar · Gara» → «MotoGP – Gran Premio del Qatar – Gara»
  const title = e.title.replaceAll(" · ", " – ");
  if (h === e.title || !withWhat) return title;
  const what = h.slice(0, h.length - e.title.length - 3);
  return `${title} (${what === sportOf(e.sportId).name ? sportInText(what) : what})`;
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
    // giorno senza dati: non è «di riposo», semplicemente il calendario non ci arriva
    const d = (k: string) => `${longDate(k).toLowerCase()}${k.slice(0, 4) === key.slice(0, 4) ? "" : ` ${k.slice(0, 4)}`}`;
    if (COVERAGE.from && key < COVERAGE.from)
      return {
        headline: "Qui il calendario non arriva.",
        text: `Il calendario di matchday parte da ${d(COVERAGE.from)}: per ${d(key)} non abbiamo eventi.`,
      };
    if (COVERAGE.to && key > COVERAGE.to)
      return {
        headline: "Qui il calendario non arriva ancora.",
        text: `Il calendario è aggiornato fino a ${d(COVERAGE.to)}: gli eventi di ${d(key)} compariranno con i prossimi aggiornamenti.`,
      };
    return {
      headline: "Giornata di riposo.",
      text: `${longDate(key)} non ci sono eventi in calendario. Un buon momento per sistemare le tue preferenze o guardare cosa arriva nei prossimi giorni.`,
    };
  }
  if (!mine.length) {
    const allSports = [...new Set(all.map((e) => sportInText(sportOf(e.sportId).name)))];
    const sports = allSports.length > 4 ? `, tra cui ${list(allSports.slice(0, 4))}` : `: ${list(allSports)}`;
    return {
      headline: "Niente di tuo, ma lo sport non si ferma.",
      text: `Tra i tuoi sport e preferiti ${when} non c'è nulla. In calendario però ${all.length === 1 ? "c'è un evento" : `ci sono ${all.length} eventi`}${sports}. ${all.length === 1 ? "Lo trovi" : "Li trovi"} qui sotto.`,
    };
  }
  // come la card in evidenza: a giornata iniziata conta ciò che è in corso o deve ancora iniziare
  const top = pickHighlight(p, mine, key === today ? now : undefined)!;
  // per "si comincia… si chiude…" contano solo gli eventi con l'orario
  const timed = mine.filter((e) => !e.timeTbd);
  const first = timed[0];
  const last = timed[timed.length - 1];
  const sports = [...new Set(mine.map((e) => sportInText(sportOf(e.sportId).name)))];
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
      ? `Un solo appuntamento ${when}: ${proseTitle(top, false)}, ${sportPhrase(top)}.`
      : sports.length === 1
        ? `${mine.length} appuntamenti di ${sports[0]}.`
        : `${mine.length} appuntamenti tra ${list(sports)}.`,
  );
  let topLive = false;
  if (timed.length > 1) {
    parts.push(
      `Si comincia alle ${timeLabel(first)} con ${proseTitle(first)}${first.id === last.id ? "" : ` e si chiude alle ${timeLabel(last)} con ${proseTitle(last)}`}.`,
    );
    if (top.id !== first.id && top.id !== last.id) {
      // se il momento clou è in corso lo si dice qui, non due volte
      topLive = key === today && now !== undefined && statusOf(top, now) === "live";
      parts.push(`Il momento clou: ${proseTitle(top)}${topLive ? ", in corso adesso" : top.timeTbd ? ", orario da definire" : ` alle ${timeLabel(top)}`}.`);
    }
  }
  // «italiani in tutti» non aggiunge niente (c'è già il contatore qui sotto): conta solo se è una parte
  if (italians && italians < mine.length && sports.length > 1)
    parts.push(`Italiani in gara in ${italians === 1 ? "un evento" : `${italians} eventi`} su ${mine.length}.`);
  // il testo di una gara finita può contenere il risultato: col no-spoiler resta fuori
  const spoiler = p.noSpoiler && !p.revealed.includes(top.id) && statusOf(top, now ?? Date.now()) === "finished";
  if (top.description && mine.length === 1 && !spoiler) parts.push(top.description);
  // a giornata iniziata: cosa succede adesso
  if (key === today && now !== undefined && mine.length > 1) {
    const live = mine.filter((e) => statusOf(e, now) === "live" && !(topLive && e.id === top.id));
    const next = mine.find((e) => statusOf(e, now) === "upcoming" && !e.timeTbd);
    const started = mine.some((e) => statusOf(e, now) !== "upcoming");
    if (live.length) parts.push(
        `In corso adesso${topLive ? " anche" : ""}: ${
          live.length <= 2
            ? list(live.map((e) => proseTitle(e)))
            : `${live.slice(0, 2).map((e) => proseTitle(e)).join(", ")} e ${live.length === 3 ? "un altro" : `altri ${live.length - 2}`}`
        }.`,
      );
    else if (started && next && !topLive) parts.push(`Il prossimo: ${proseTitle(next)} alle ${timeLabel(next)}.`);
    else if (started && !mine.some((e) => statusOf(e, now) !== "finished")) parts.push("Per oggi è tutto: risultati e programma restano qui sotto.");
  }
  return { headline, text: parts.join(" ") };
}
