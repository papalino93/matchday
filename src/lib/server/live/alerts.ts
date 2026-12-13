import "server-only";
import type { SportEvent } from "@/lib/types";
import { DISC_NAME, fisRaceFor, fmtTime, standings, type FisEntry, type FisRace } from "./fis";
import { fieCompsFor, fieRounds, ROUND_NAME, WEAPON_NAME, type Bout, type FieComp, type Round } from "./fie";

/**
 * Avvisi in diretta: sci alpino (live timing FIS) e scherma (tabelloni FIE).
 * Brevi, con il link alla pagina ufficiale; ogni avviso ha una chiave e parte una volta sola.
 */
export interface LiveAlert {
  key: string;
  title: string;
  body: string;
  official: { text: string; url: string };
  /** «event»: chi riceve i promemoria di questo evento. fan: solo chi segue quell'atleta (nome normalizzato). */
  to: "event" | { fan: string };
}

export const normName = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, " ").trim();

const ITA = "ITA";
/** Quanti atleti partono ancora prima di lui: sotto questa soglia l'avviso «tocca a lui» (≈ 1 minuto e mezzo l'uno). */
const SOON = 6;

const gap = (ms: number) => (ms < 0.005 ? "" : ` +${(ms / 1000).toFixed(2)}`);
const genderWord = (g: "M" | "W" | "F") => (g === "M" ? "maschile" : "femminile");
const azzurri = (g: "M" | "W" | "F") => (g === "M" ? "Azzurri" : "Azzurre");
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

/* ---------------- sci alpino ---------------- */

export function skiAlerts(e: SportEvent, race: FisRace): LiveAlert[] {
  const out: LiveAlert[] = [];
  const twoRuns = race.disc === "SL" || race.disc === "GS";
  const what = `${DISC_NAME[race.disc]} ${genderWord(race.gender)}, ${race.place}`;
  const official = { text: "Tempi in diretta (FIS)", url: race.liveUrl };
  const r0 = race.runs[0];
  const r1 = race.runs[1];
  if (!r0) return out;
  const last = twoRuns ? r1 : r0;

  // fine 1ª manche (gigante e slalom): chi guida, dove sono gli italiani, a che ora la 2ª
  if (twoRuns && r0.done && !(r1 && r1.entries.some((x) => x.time))) {
    const st = standings(race, 0);
    const lead = st[0];
    if (lead) {
      const ita = st.map((x, i) => ({ ...x, rank: i + 1 })).filter((x) => x.e.nat === ITA);
      const top = ita.filter((x) => x.rank <= 30).map((x) => `${x.rank}° ${surname(x.e)}${gap(x.total - lead.total)}`);
      const out30 = ita.filter((x) => x.rank > 30).map((x) => surname(x.e));
      const dnf = r0.entries.filter((x) => x.nat === ITA && /^(dnf|dsq|dq)/i.test(x.status)).map(surname);
      const parts = [`In testa ${lead.e.name} (${lead.e.nat}) in ${fmtTime(lead.total)}.`];
      parts.push(top.length ? `${azzurri(race.gender)}: ${top.join(", ")}.` : `Nessun italiano tra i primi 30.`);
      if (out30.length) parts.push(`Fuori dai 30: ${list(out30)}.`);
      if (dnf.length) parts.push(`Non arrivat${race.gender === "M" ? "i" : "e"} al traguardo: ${list(dnf)}.`);
      if (r1?.startAt) parts.push(`2ª manche alle ${r1.startAt} (ora locale).`);
      out.push({ key: "r1", title: `⛷️ ${what} · fine 1ª manche`, body: parts.join(" "), official, to: "event" });
    }
  }

  // 2ª manche: gli italiani nei primi 15 della 1ª stanno per partire (scendono per ultimi)
  const goIds = new Set<number>();
  if (twoRuns && r1 && r1.started && !r1.done) {
    const st0 = standings(race, 0);
    const cur = r1.entries.findIndex((x) => !/^(finish|dnf|dns|dsq|dq|nps|dnq)/i.test(x.status));
    if (cur >= 0) {
      r1.entries.forEach((x, j) => {
        if (x.nat !== ITA || j < cur || j - cur > SOON || x.status === "finish") return;
        const rank = st0.findIndex((s) => s.e.id === x.id) + 1;
        if (!rank || rank > 15) return;
        const before = j - cur;
        goIds.add(x.id);
        out.push({
          key: `go:${x.id}`,
          title: `⛷️ ${before <= 1 ? "Tocca a" : "Tra pochi minuti tocca a"} ${x.name}`,
          body: `${what}, 2ª manche: è ${rank}°${gap(st0[rank - 1].total - st0[0].total)} dopo la prima.${before > 1 ? ` Prima di ${pron(race)} partono ancora ${before}.` : ""}`,
          official,
          to: "event",
        });
      });
    }
  }

  // chi segue un atleta: avviso quando sta per partire, in ogni manche (anche discesa e superG)
  for (const [ri, run] of race.runs.entries()) {
    if (!run.started || run.done) continue;
    const cur = run.entries.findIndex((x) => !/^(finish|dnf|dns|dsq|dq|nps|dnq)/i.test(x.status));
    if (cur < 0) continue;
    run.entries.forEach((x, j) => {
      if (j < cur || j - cur > SOON || x.status === "finish") return;
      if (ri === 1 && goIds.has(x.id)) return; // c'è già l'avviso per tutti
      const n = twoRuns ? `${ri + 1}ª manche` : "gara";
      out.push({
        key: `fan:${ri}:${x.id}`,
        title: `⛷️ ${j - cur <= 1 ? "Tocca a" : "Tra pochi minuti tocca a"} ${x.name}`,
        body: `${what}, ${n}: pettorale ${x.bib}.${j - cur > 1 ? ` Prima partono ancora ${j - cur}.` : ""}`,
        official,
        to: { fan: normName(`${x.first} ${x.last}`) },
      });
    });
  }

  // risultato finale
  if (last?.done) {
    const st = standings(race, twoRuns ? 1 : 0);
    const win = st[0];
    if (win) {
      const ita = st.map((x, i) => ({ ...x, rank: i + 1 })).filter((x) => x.e.nat === ITA && x.rank <= 30);
      const podium = st.slice(0, 3).map((x, i) => `${i + 1}. ${surname(x.e)} (${x.e.nat})`).join(", ");
      const parts = [`Podio: ${podium}.`];
      if (ita.length) parts.push(`${azzurri(race.gender)}: ${ita.map((x) => `${x.rank}° ${surname(x.e)}${gap(x.total - win.total)}`).join(", ")}.`);
      out.push({ key: "end", title: `🏁 ${what}: vince ${win.e.name}`, body: parts.join(" "), official, to: "event" });
    }
  }
  return out;
}

const surname = (x: FisEntry) => x.name.replace(x.first, "").trim() || x.name;
const pron = (race: FisRace) => (race.gender === "M" ? "lui" : "lei");

/* ---------------- scherma ---------------- */

export function fencingAlerts(c: FieComp, rounds: Round[]): LiveAlert[] {
  const official = { text: "Tabellone ufficiale (FIE)", url: `https://fie.org/competitions/${c.season}/${c.competitionId}` };
  const what = `${WEAPON_NAME[c.weapon]} ${genderWord(c.gender)}, ${c.location}`;
  const g = c.gender;
  // solo l'ultimo turno concluso con italiani dentro (se ne chiudono due tra un giro e l'altro, vale il più avanzato)
  const done = rounds.filter((r) => r.done && r.size <= 32 && withItalians(r).length);
  const r = done[done.length - 1];
  if (!r) return [];
  const ita = withItalians(r);
  const won = ita.filter(({ me }) => me.winner).map(({ me }) => me.name);
  const lost = ita.filter(({ me }) => !me.winner).map(({ me, op }) => `${me.name} (${me.score ?? "–"}-${op.score ?? "–"} con ${op.name}, ${op.nat})`);
  let title: string;
  const parts: string[] = [];
  if (r.size === 2) {
    const b = ita[0];
    title = b.me.winner ? `🥇 ${what}: vince ${b.me.name}!` : `🥈 ${what}: ${b.me.name} ${g === "M" ? "secondo" : "seconda"}`;
    if (ita.length === 2) title = `🥇🥈 ${what}: finale tutta italiana, vince ${won[0]}`;
    else parts.push(b.me.winner ? `Batte ${b.op.name} (${b.op.nat}) ${b.me.score}-${b.op.score} in finale.` : `Perde la finale ${b.me.score}-${b.op.score} con ${b.op.name} (${b.op.nat}).`);
  } else if (r.size === 4) {
    title = `🤺 ${what} · semifinali`;
    if (won.length) parts.push(`In finale: ${list(won)}.`);
    if (lost.length) parts.push(`Bronzo per ${list(lost)}.`);
  } else {
    title = `🤺 ${what} · ${ROUND_NAME[r.size] ?? `turno dei ${r.size}`}`;
    const at = (n: number) => AT_ROUND[n] ?? `al turno dei ${n}`;
    if (won.length) parts.push(`${r.size === 8 ? "In semifinale, medaglia sicura" : cap(at(r.size / 2))}: ${list(won)}.`);
    if (lost.length) parts.push(`Fuori ${at(r.size)}: ${lost.join("; ")}.`);
    if (!won.length) parts.push(`Nessun${g === "M" ? " italiano" : "a italiana"} ${at(r.size / 2)}.`);
  }
  return [{ key: `f${c.competitionId}:${r.size}`, title, body: parts.join(" "), official, to: "event" }];
}

const AT_ROUND: Record<number, string> = { 64: "ai trentaduesimi", 32: "ai sedicesimi", 16: "agli ottavi", 8: "ai quarti", 4: "in semifinale", 2: "in finale" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function withItalians(r: Round): { me: Bout["a"]; op: Bout["b"] }[] {
  return r.bouts
    .filter((b) => !b.bye)
    .flatMap((b) => [b.a.nat === ITA ? { me: b.a, op: b.b } : null, b.b.nat === ITA ? { me: b.b, op: b.a } : null])
    .filter(Boolean) as { me: Bout["a"]; op: Bout["b"] }[];
}

/* ---------------- quali eventi seguire adesso ---------------- */

/** Finestra in cui leggiamo i dati: sci dalle 15 prima del via a 5 ore dopo; scherma per i giorni della gara. */
export function inWindow(e: SportEvent, now: number): boolean {
  const start = new Date(e.start).getTime();
  if (e.sportId === "sci-alpino") return now > start - 15 * 60000 && now < start + 5 * 3600000;
  if (e.sportId === "scherma") return now > start - 3 * 3600000 && now < start + 3.5 * 86400000;
  return false;
}

/** Tutti gli avvisi del momento per un evento. */
export async function alertsFor(e: SportEvent, now: number): Promise<LiveAlert[]> {
  try {
    if (e.sportId === "sci-alpino") {
      const race = await fisRaceFor(e);
      return race ? skiAlerts(e, race) : [];
    }
    if (e.sportId === "scherma") {
      // la scherma cambia piano (gironi, poi tabellone): un giro ogni 10 minuti basta
      if (new Date(now).getUTCMinutes() % 10 >= 5) return [];
      const today = new Date(now).toISOString().slice(0, 10);
      const comps = (await fieCompsFor(e)).filter((c) => c.endDate >= today && c.startDate <= today);
      const out: LiveAlert[] = [];
      for (const c of comps) out.push(...fencingAlerts(c, await fieRounds(c)));
      return out;
    }
  } catch (err) {
    console.error("live:", e.id, (err as Error).message);
  }
  return [];
}
