import "server-only";
import { unserialize, type PhpValue } from "./php";
import type { SportEvent } from "@/lib/types";

/**
 * Live timing FIS dello sci alpino (live.fis-ski.com). Nessuna chiave: sono i file che legge la pagina
 * pubblica dei tempi. Li leggiamo di rado (un giro ogni 5 minuti, solo durante le gare in agenda)
 * e non ripubblichiamo classifiche: solo un avviso breve con il link alla pagina ufficiale.
 */

const UA = { "user-agent": "matchday (avvisi personali, una lettura ogni 5 minuti)" };

export type Disc = "SL" | "GS" | "SG" | "DH";
export const DISC_NAME: Record<Disc, string> = { SL: "Slalom", GS: "Gigante", SG: "Supergigante", DH: "Discesa" };

export interface FisEntry { id: number; name: string; first: string; last: string; nat: string; status: string; bib: number; time?: number }
export interface FisRun { entries: FisEntry[]; started: boolean; done: boolean; startAt?: string }
export interface FisRace { codex: string; place: string; disc: Disc; gender: "M" | "W"; category: string; message: string; runs: FisRun[]; liveUrl: string }

/** Disciplina e sesso dal titolo dell'evento in agenda; null se non è una gara da seguire live. */
export function raceKind(e: SportEvent): { disc: Disc; gender: "M" | "W" } | null {
  if (e.sportId !== "sci-alpino") return null;
  const t = e.title.toLowerCase();
  if (/combinata|parallel|squadre|team/.test(t)) return null;
  const gender = /femminil|donne/.test(t) ? "W" : /maschil|uomini/.test(t) ? "M" : null;
  if (!gender) return null;
  const disc: Disc | null = /supergigante|super-g|superg/.test(t) ? "SG" : /discesa/.test(t) ? "DH" : /gigante/.test(t) ? "GS" : /slalom/.test(t) ? "SL" : null;
  return disc ? { disc, gender } : null;
}

const FIS_DISC: [RegExp, Disc][] = [[/super\s*-?g/i, "SG"], [/downhill/i, "DH"], [/giant slalom/i, "GS"], [/slalom/i, "SL"]];

/** Le gare dell'elenco «live» della FIS: codice, data, località, nome. */
async function liveList(): Promise<{ codex: string; at: number; place: string; name: string }[]> {
  const res = await fetch("https://www.fis-ski.com/DB/alpine-skiing/live.html", { headers: UA, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];
  const html = (await res.text()).replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&");
  const out: { codex: string; at: number; place: string; name: string }[] = [];
  const re = /live\.fis-ski\.com\/al\/(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const seg = html.slice(m.index, m.index + 2500);
    const iso = /data-iso-date="([^"]+)"/.exec(seg)?.[1];
    const cells = seg.replace(/<[^>]+>/g, "|").replace(/\s+/g, " ").split("|").map((x) => x.trim()).filter(Boolean);
    // celle: «13 Dec», codice, località, nome gara, stato…
    const i = cells.findIndex((c) => /^\d{4}$/.test(c));
    if (!iso || i < 0) continue;
    out.push({ codex: m[1], at: new Date(iso).getTime(), place: cells[i + 1] ?? "", name: cells[i + 2] ?? "" });
  }
  return out;
}

/** Converte il testo ricevuto nei byte originali (il server codifica due volte in UTF-8). */
function originalBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

const obj = (v: PhpValue | undefined): { [k: string]: PhpValue } => (v && typeof v === "object" ? v : {});
const arr = (v: PhpValue | undefined): PhpValue[] => Object.values(obj(v));
/** «PINHEIRO BRAATHEN» → «Pinheiro Braathen», «MCGRATH» → «McGrath». */
export const titleCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/(^|[\s'-])Mc(\p{L})/gu, (_, a: string, b: string) => `${a}Mc${b.toUpperCase()}`);
const TERMINAL = /^(finish|dnf|dns|dsq|dq|nps|dnq)/i;

/** Legge lo stato di una gara dal live timing. */
export async function fisRace(codex: string): Promise<FisRace | null> {
  const res = await fetch(`https://live.fis-ski.com/al${codex}/main.xml`, { headers: UA, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) return null;
  return parseFisRace(codex, await res.text());
}

/**
 * Interpreta il file del live timing. Le manche stanno al terzo livello:
 * startlist[gara]["0"][manche], result[gara][manche], racedef[gara][manche], runinfo[gara][manche]
 * (accanto alla gara c'è «D», il sorteggio, che non ci serve).
 */
export function parseFisRace(codex: string, raw: string): FisRace | null {
  const text = raw.replace(/^\s*<lt>/, "").replace(/<\/lt>\s*$/, "");
  let o: { [k: string]: PhpValue };
  try {
    o = obj(unserialize(originalBytes(text)));
  } catch {
    return null;
  }
  const info = obj(o.raceinfodetail);
  const name = String(info.name ?? "");
  const disc = FIS_DISC.find(([r]) => r.test(name))?.[1];
  if (!disc) return null;
  const racers = new Map<number, PhpValue[]>(arr(o.racers).map((r) => [Number(arr(r)[0]), arr(r)]));
  const k = Object.keys(obj(o.startlist)).find((x) => /^\d+$/.test(x));
  const runs: FisRun[] = [];
  const firstSplit: Map<number, number>[] = [];
  const lists = k === undefined ? {} : obj(obj(obj(o.startlist)[k])["0"]);
  // anche le manche annunciate (orario in runinfo) ma senza ancora l'ordine di partenza
  const keys = new Set([...Object.keys(lists), ...(k === undefined ? [] : Object.keys(obj(obj(o.runinfo)[k])))]);
  for (const m of [...keys].filter((x) => /^\d+$/.test(x)).sort((a, b) => Number(a) - Number(b))) {
    const list = arr(lists[m]);
    const results = obj(obj(obj(o.result)[k!])[m]);
    const def = obj(obj(obj(o.racedef)[k!])[m]);
    const finKey = Object.keys(def).find((d) => arr(def[d])[0] === "finish");
    const splits = new Map<number, number>();
    const entries: FisEntry[] = list.map((x, i) => {
      const a = arr(x);
      const id = Number(a[0]);
      const r = racers.get(id) ?? [];
      const time = finKey !== undefined ? Number(obj(results[String(i)])[finKey]) : NaN;
      const split = Number(arr(results[String(i)])[0]);
      if (split > 0) splits.set(id, split);
      const last = String(r[1] ?? "");
      const first = String(r[2] ?? "");
      return { id, bib: Number(a[1]), status: String(a[2] ?? ""), name: `${first} ${titleCase(last)}`.trim(), first, last, nat: String(r[3] ?? ""), ...(Number.isFinite(time) && time > 0 ? { time } : {}) };
    });
    const ri = arr(obj(obj(o.runinfo)[k!])[m]);
    const startAt = ri.length > 6 && Number(ri[5]) >= 0 ? `${String(ri[5]).padStart(2, "0")}:${String(ri[6]).padStart(2, "0")}` : undefined;
    const started = entries.some((x) => x.status && x.status !== "nextstart");
    const done = entries.length > 0 && entries.every((x) => TERMINAL.test(x.status)) && entries.some((x) => x.time);
    runs.push({ entries, started, done, ...(startAt ? { startAt } : {}) });
    firstSplit.push(splits);
  }
  // dalla 2ª manche la FIS dà i tempi già sommati alle manche precedenti: li riportiamo al tempo della sola manche.
  // Si riconosce dal primo intermedio, che da solo dura pochi secondi e sommato supera il totale fin lì.
  for (let m = 1; m < runs.length; m++) {
    const before = (id: number) => runs.slice(0, m).reduce((t, r) => (t >= 0 && r.entries.find((x) => x.id === id)?.time ? t + r.entries.find((x) => x.id === id)!.time! : -1), 0);
    const votes = [...firstSplit[m]].map(([id, split]) => [before(id), split]).filter(([b]) => b > 0);
    if (!votes.length || votes.filter(([b, split]) => split > b).length * 2 <= votes.length) continue;
    for (const x of runs[m].entries) {
      const b = before(x.id);
      if (x.time && b > 0 && x.time > b) x.time -= b;
      else delete x.time;
    }
  }
  // gara chiusa in anticipo (meteo, interruzione): chi non è partito resta senza stato, ma la FIS scrive «Race completed»
  const message = String(o.message ?? "");
  const lastRun = [...runs].reverse().find((r) => r.entries.some((x) => x.time));
  if (lastRun && /^race completed/i.test(message)) lastRun.done = true;
  return {
    codex, disc, place: String(info.place ?? ""), gender: info.gender === "W" || info.gender === "L" ? "W" : "M",
    category: String(info.category ?? ""), message, runs,
    liveUrl: `https://live.fis-ski.com/lv-al${codex}.htm`,
  };
}

const CUP = /^(WC|WSC|OWG)$/;

/** Trova nel live timing la gara di Coppa (o Mondiali, Olimpiadi) che corrisponde all'evento. */
export async function fisRaceFor(e: SportEvent): Promise<FisRace | null> {
  const kind = raceKind(e);
  if (!kind) return null;
  const at = new Date(e.start).getTime();
  const list = (await liveList()).filter((r) => {
    if (Math.abs(r.at - at) > 12 * 3600000) return false;
    const g = /^women/i.test(r.name) ? "W" : /^men|^man/i.test(r.name) ? "M" : null;
    if (g !== kind.gender || /training/i.test(r.name)) return false;
    return FIS_DISC.find(([re]) => re.test(r.name))?.[1] === kind.disc;
  });
  for (const r of list.slice(0, 3)) {
    const race = await fisRace(r.codex);
    if (race && CUP.test(race.category)) return race;
  }
  return null;
}

/** Classifica di una manche (tempo della manche) o complessiva fino a quella manche. */
export function standings(race: FisRace, upTo: number): { e: FisEntry; total: number }[] {
  const ids = race.runs[upTo]?.entries.filter((x) => x.time).map((x) => x.id) ?? [];
  const out: { e: FisEntry; total: number }[] = [];
  for (const id of ids) {
    let total = 0;
    let ok = true;
    for (let r = 0; r <= upTo; r++) {
      const t = race.runs[r].entries.find((x) => x.id === id)?.time;
      if (!t) { ok = false; break; }
      total += t;
    }
    if (ok) out.push({ e: race.runs[upTo].entries.find((x) => x.id === id)!, total });
  }
  return out.sort((a, b) => a.total - b.total);
}

export function fmtTime(ms: number): string {
  const s = ms / 1000;
  if (s < 60) return s.toFixed(2);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, "0")}`;
}
