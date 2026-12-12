/**
 * Dati DIMOSTRATIVI. Generano un palinsesto realistico ma NON reale, sempre
 * centrato sulla data corrente, così l'app è navigabile prima del collegamento
 * alle fonti vere (Fase 2). Ogni giorno è deterministico: stessi input, stessi eventi.
 */
import type { SportEvent, TvChannel } from "@/lib/types";
import { addDays, daysBetween, romeDate, weekday } from "@/lib/time";
import { TEAM_BY_ID } from "./entities";

/* ---------- RNG deterministico ---------- */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(arr: T[], seed: string): T[] {
  const r = rng(seed);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ---------- Canali TV ---------- */
const tv = (...names: string[]): TvChannel[] =>
  names.map((n) => ({ name: n, free: FREE.has(n) }));
const FREE = new Set(["Rai 1", "Rai 2", "Rai Sport", "Sportitalia", "Italia 1", "Canale 5", "TV8", "SuperTennis"]);

/* ---------- Utilità ---------- */
function mondayOf(key: string): string {
  const w = weekday(key);
  return addDays(key, w === 0 ? -6 : 1 - w);
}
const SEASON_START = "2026-08-24";
function round(key: string, total: number): number {
  return (Math.floor(daysBetween(SEASON_START, mondayOf(key)) / 7) % total + total) % total + 1;
}
const month = (key: string) => Number(key.slice(5, 7));
const dom = (key: string) => Number(key.slice(8, 10));
const winter = (key: string) => [12, 1, 2, 3].includes(month(key));
const footballSeason = (key: string) => ![6, 7].includes(month(key));

type Draft = Omit<SportEvent, "id" | "start"> & { time: string; slug: string };

function score(seed: string, max = 4): string {
  const r = rng(seed);
  return `${Math.floor(r() * max)} – ${Math.floor(r() * max)}`;
}

function match(
  key: string,
  time: string,
  sportId: string,
  competitionId: string,
  homeId: string,
  awayId: string,
  channels: TvChannel[],
  extra: Partial<Draft> = {},
): Draft {
  const h = TEAM_BY_ID[homeId];
  const a = TEAM_BY_ID[awayId];
  return {
    slug: `${competitionId}-${homeId}-${awayId}`,
    time,
    sportId,
    competitionId,
    title: `${h?.name ?? homeId} – ${a?.name ?? awayId}`,
    homeId,
    awayId,
    italians: !!(h?.italian || a?.italian),
    tv: channels,
    result: score(`${key}${homeId}${awayId}`, 4),
    ...extra,
  };
}

/* ---------- Calcio ---------- */
const SERIE_A = ["fiorentina", "inter", "milan", "juventus", "napoli", "roma", "lazio", "atalanta", "bologna", "torino", "genoa", "udinese"];
const PRIMAVERA = ["fiorentina-primavera", "inter-primavera", "roma-primavera", "juventus-primavera"];
const FEMMINILE = ["fiorentina-femminile", "juventus-women", "roma-femminile", "inter-women"];
const EUROPE = ["real-madrid", "bayern", "liverpool", "psg", "arsenal", "barcellona"];

const STADIUMS: Record<string, string> = {
  fiorentina: "Stadio Artemio Franchi, Firenze",
  inter: "San Siro, Milano",
  milan: "San Siro, Milano",
  juventus: "Allianz Stadium, Torino",
  napoli: "Stadio Maradona, Napoli",
  roma: "Stadio Olimpico, Roma",
  lazio: "Stadio Olimpico, Roma",
  atalanta: "Gewiss Stadium, Bergamo",
  bologna: "Stadio Dall'Ara, Bologna",
  "fiorentina-primavera": "Viola Park, Bagno a Ripoli",
  "fiorentina-femminile": "Viola Park, Bagno a Ripoli",
};

function pairs(list: string[], seed: string): [string, string][] {
  const s = shuffle(list, seed);
  const out: [string, string][] = [];
  for (let i = 0; i + 1 < s.length; i += 2) out.push([s[i], s[i + 1]]);
  return out;
}

function calcio(key: string): Draft[] {
  if (!footballSeason(key)) return [];
  const out: Draft[] = [];
  const w = weekday(key);
  const monday = mondayOf(key);
  const r = round(key, 38);

  // Serie A: 6 partite per weekend
  const sa = pairs(SERIE_A, `sa${monday}`);
  const slots: [number, string, TvChannel[]][] = [
    [6, "15:00", tv("DAZN")],
    [6, "18:00", tv("DAZN")],
    [6, "20:45", tv("DAZN", "Sky Sport")],
    [0, "12:30", tv("DAZN")],
    [0, "15:00", tv("DAZN", "Sky Sport")],
    [0, "20:45", tv("DAZN")],
  ];
  sa.forEach(([h, a], i) => {
    const [d, time, ch] = slots[i];
    if (d === w)
      out.push(
        match(key, time, "calcio", "serie-a", h, a, ch, {
          phase: `${r}ª giornata`,
          venue: STADIUMS[h],
          description: `${TEAM_BY_ID[h].name} e ${TEAM_BY_ID[a].name} si affrontano nella ${r}ª giornata di Serie A.`,
        }),
      );
  });

  // Primavera 1
  const pr = pairs(PRIMAVERA, `pr${monday}`);
  if (w === 6) out.push(match(key, "11:00", "calcio", "primavera-1", pr[0][0], pr[0][1], tv("Sportitalia"), { phase: `${r}ª giornata`, venue: STADIUMS[pr[0][0]], description: "Il campionato Primavera: i talenti dei vivai italiani in campo." }));
  if (w === 0) out.push(match(key, "13:00", "calcio", "primavera-1", pr[1][0], pr[1][1], tv("Sportitalia"), { phase: `${r}ª giornata`, venue: STADIUMS[pr[1][0]], description: "Il campionato Primavera: i talenti dei vivai italiani in campo." }));

  // Serie A Femminile
  const fe = pairs(FEMMINILE, `fe${monday}`);
  if (w === 6) out.push(match(key, "14:30", "calcio", "serie-a-femminile", fe[0][0], fe[0][1], tv("DAZN"), { venue: STADIUMS[fe[0][0]], description: "Serie A Femminile: sfida tra due delle squadre di vertice." }));
  if (w === 0) out.push(match(key, "12:30", "calcio", "serie-a-femminile", fe[1][0], fe[1][1], tv("Rai Sport", "DAZN"), { venue: STADIUMS[fe[1][0]], description: "Serie A Femminile, la partita della domenica in chiaro." }));

  // Coppe europee (settimane alterne, fino a metà dicembre)
  const cupWeek = Math.floor(daysBetween(SEASON_START, monday) / 7) % 2 === 0 && !(month(key) === 12 && dom(key) > 14) && month(key) !== 1;
  if (cupWeek) {
    const ita = shuffle(["inter", "napoli", "juventus", "atalanta", "milan"], `cl${monday}`);
    const eu = shuffle(EUROPE, `eu${monday}`);
    if (w === 2) {
      out.push(match(key, "18:45", "calcio", "champions-league", ita[0], eu[0], tv("Sky Sport"), { phase: "Fase campionato", description: "Champions League: serata europea per un'italiana." }));
      out.push(match(key, "21:00", "calcio", "champions-league", eu[1], ita[1], tv("Sky Sport", "Prime Video"), { phase: "Fase campionato", description: "Trasferta di lusso in Champions League." }));
    }
    if (w === 3) {
      out.push(match(key, "21:00", "calcio", "champions-league", ita[2], eu[2], tv("Sky Sport"), { phase: "Fase campionato" }));
      out.push(match(key, "21:00", "calcio", "champions-league", eu[3], eu[4], tv("Sky Sport"), { phase: "Fase campionato" }));
    }
    if (w === 4) {
      out.push(match(key, "18:45", "calcio", "europa-league", "roma", eu[5], tv("Sky Sport"), { phase: "Fase campionato" }));
      out.push(match(key, "21:00", "calcio", "conference-league", "fiorentina", eu[4], tv("Sky Sport"), { phase: "Fase campionato", description: "Conference League: la Fiorentina in Europa." }));
    }
  }

  // Coppa Italia (gennaio)
  if (month(key) === 1 && (w === 2 || w === 3) && dom(key) > 7 && dom(key) < 22) {
    const ci = pairs(SERIE_A, `ci${monday}`);
    const [h, a] = ci[w === 2 ? 0 : 1];
    out.push(match(key, "21:00", "calcio", "coppa-italia", h, a, tv("Italia 1"), { phase: "Ottavi di finale", description: "Coppa Italia, gara secca: chi perde è fuori." }));
  }
  return out;
}

/* ---------- Sport invernali ---------- */
const SCI_RACES = [
  { t: "Slalom gigante", g: "F", ath: ["brignone"] },
  { t: "Discesa libera", g: "F", ath: ["goggia", "brignone"] },
  { t: "Super-G", g: "M", ath: ["paris"] },
  { t: "Slalom speciale", g: "M", ath: [] as string[] },
  { t: "Discesa libera", g: "M", ath: ["paris"] },
  { t: "Super-G", g: "F", ath: ["goggia", "brignone"] },
];
const SCI_VENUES = ["Val d'Isère", "Alta Badia", "Val Gardena", "Courchevel", "Semmering", "Kranjska Gora", "Wengen", "Cortina d'Ampezzo", "Kitzbühel"];

function invernali(key: string): Draft[] {
  if (!winter(key)) return [];
  const out: Draft[] = [];
  const w = weekday(key);
  const monday = mondayOf(key);
  const r = rng(`win${key}`);

  if (w === 6 || w === 0) {
    const venue = SCI_VENUES[hash(monday) % SCI_VENUES.length];
    const classic = venue === "Kitzbühel" || venue === "Wengen" || (month(key) === 12 && dom(key) >= 27);
    const vName = month(key) === 12 && dom(key) >= 27 ? "Bormio" : venue;
    const race = SCI_RACES[(hash(key) >>> 3) % SCI_RACES.length];
    const label = `${race.t} ${race.g === "F" ? "femminile" : "maschile"}`;
    out.push({
      slug: `cdm-sci-${label}`,
      time: "10:30",
      sportId: "sci-alpino",
      competitionId: "cdm-sci",
      title: label,
      phase: vName,
      athleteIds: race.ath,
      italians: true,
      tier: classic ? 2 : undefined,
      venue: vName,
      tv: tv("Rai 2", "Eurosport"),
      description: classic
        ? `Una delle gare classiche della Coppa del Mondo: ${label.toLowerCase()} a ${vName}.`
        : `Coppa del Mondo di sci alpino: ${label.toLowerCase()} a ${vName}.`,
    });
  }

  if (w >= 4 || w === 0) {
    const formats = ["Sprint", "Inseguimento", "Mass start", "Individuale", "Staffetta"];
    const f = formats[(hash(key) >>> 5) % formats.length];
    const g = r() > 0.5 ? "maschile" : "femminile";
    out.push({
      slug: `cdm-biathlon-${f}-${g}`,
      time: g === "maschile" ? "14:15" : "11:30",
      sportId: "biathlon",
      competitionId: "cdm-biathlon",
      title: `${f} ${g}`,
      athleteIds: g === "maschile" ? ["giacomel"] : ["vittozzi"],
      italians: true,
      tv: tv("Rai Sport", "Eurosport"),
      description: `Coppa del Mondo di biathlon, ${f.toLowerCase()} ${g}.`,
    });
  }

  // Tour de Ski: 28 dicembre – 4 gennaio circa
  const tds = (month(key) === 12 && dom(key) >= 28) || (month(key) === 1 && dom(key) <= 4);
  if (tds) {
    out.push({
      slug: "tour-de-ski",
      time: "13:00",
      sportId: "sci-fondo",
      competitionId: "tour-de-ski",
      title: "Tour de Ski · tappa",
      athleteIds: ["pellegrino"],
      italians: true,
      tv: tv("Rai Sport", "Eurosport"),
      description: "Il Tour de Ski, la corsa a tappe dello sci di fondo.",
    });
  } else if (w === 6 || w === 0) {
    out.push({
      slug: "cdm-fondo",
      time: "12:00",
      sportId: "sci-fondo",
      competitionId: "cdm-fondo",
      title: w === 6 ? "Sprint tecnica libera" : "10 km tecnica classica",
      athleteIds: ["pellegrino"],
      italians: true,
      tv: tv("Eurosport"),
    });
  }

  if (w === 6) {
    out.push({
      slug: "cdm-slittino",
      time: "09:45",
      sportId: "slittino",
      competitionId: "cdm-slittino",
      title: "Singolo maschile",
      italians: true,
      tv: tv("Eurosport"),
    });
    out.push({
      slug: "cdm-snowboard",
      time: "13:15",
      sportId: "snowboard",
      competitionId: "cdm-snowboard",
      title: "Slalom gigante parallelo",
      italians: true,
      tv: tv("Eurosport"),
    });
  }
  return out;
}

/* ---------- Basket, volley, rugby, pallanuoto ---------- */
const LBA = ["olimpia-milano", "virtus-bologna", "venezia-basket", "trento-basket"];
const SUPERLEGA = ["perugia-volley", "trento-volley", "civitanova", "piacenza-volley"];

function squadre(key: string): Draft[] {
  const out: Draft[] = [];
  const w = weekday(key);
  const monday = mondayOf(key);
  if ([7, 8].includes(month(key))) return out;

  if (w === 0) {
    const [g1, g2] = pairs(LBA, `lba${monday}`);
    out.push(match(key, "17:00", "basket", "lba", g1[0], g1[1], tv("DAZN"), { phase: `${round(key, 30)}ª giornata` }));
    out.push(match(key, "20:00", "basket", "lba", g2[0], g2[1], tv("Rai Sport", "DAZN"), { phase: `${round(key, 30)}ª giornata` }));
    const [v1, v2] = pairs(SUPERLEGA, `sl${monday}`);
    out.push(match(key, "18:00", "volley", "superlega", v1[0], v1[1], tv("Rai Sport", "VBTV"), { description: "Superlega: sfida tra due delle grandi del volley italiano." }));
    out.push(match(key, "15:30", "volley", "superlega", v2[0], v2[1], tv("VBTV")));
  }
  if (w === 6) {
    out.push(match(key, "20:30", "volley", "serie-a1-femminile-volley", "conegliano", "milano-volley-f", tv("Rai Sport", "VBTV"), { description: "Serie A1 femminile: in campo le campionesse di Conegliano." }));
    out.push({ slug: "pallanuoto-recco", time: "15:00", sportId: "pallanuoto", competitionId: "pallanuoto-serie-a", title: "Pro Recco in campo", homeId: "pro-recco", italians: true, tv: tv("Waterpolo TV") });
  }
  if (w === 2 || w === 4) {
    const ita = w === 2 ? "olimpia-milano" : "virtus-bologna";
    const away = shuffle(["real-madrid-basket", "fenerbahce"], `el${key}`)[0];
    out.push(match(key, "20:30", "basket", "eurolega", ita, away, tv("Sky Sport"), { description: "Eurolega: l'élite del basket europeo." }));
  }
  if (w === 3 && month(key) !== 12) {
    out.push(match(key, "20:30", "volley", "champions-volley", "perugia-volley", "trento-volley", tv("DAZN")));
  }

  // NBA: notte italiana
  if (w !== 1) {
    out.push({
      slug: "nba-notte",
      time: "02:00",
      sportId: "basket",
      competitionId: "nba",
      title: "NBA · partita della notte",
      italians: false,
      tv: tv("Sky Sport", "NBA League Pass"),
    });
  }

  // Rugby: Champions Cup a dicembre e gennaio, Sei Nazioni febbraio-marzo
  const m = month(key);
  if ((m === 12 || m === 1) && (w === 6 || w === 0)) {
    out.push(match(key, w === 6 ? "14:00" : "16:15", "rugby", "champions-cup-rugby", w === 6 ? "benetton" : "leinster", w === 6 ? "tolosa" : "zebre", tv("Sky Sport"), { description: "Champions Cup: il meglio del rugby europeo per club." }));
  }
  if ((m === 2 || m === 3) && w === 6) {
    out.push({ slug: "sei-nazioni-italia", time: "15:15", sportId: "rugby", competitionId: "sei-nazioni", title: "Sei Nazioni · Italia in campo", homeId: "italia-rugby", italians: true, italyNational: true, tv: tv("Rai 2", "Sky Sport"), description: "Sei Nazioni: gli azzurri in campo." });
  }
  return out;
}

/* ---------- Tennis, motori, ciclismo, atletica ---------- */
function individuali(key: string): Draft[] {
  const out: Draft[] = [];
  const m = month(key);
  const d = dom(key);
  const w = weekday(key);

  // Tennis
  if (m === 1 && d >= 2 && d <= 11) {
    out.push({ slug: "united-cup", time: "07:00", sportId: "tennis", competitionId: "united-cup", title: "United Cup · Italia in campo", athleteIds: ["paolini", "cobolli"], italians: true, italyNational: true, tv: tv("SuperTennis", "Sky Sport") });
  }
  if (m === 1 && d >= 18) {
    out.push({ slug: "ao-sinner", time: "09:00", sportId: "tennis", competitionId: "slam", title: "Australian Open · match di Sinner", phase: "Melbourne", athleteIds: ["sinner"], italians: true, tv: tv("Eurosport", "HBO Max"), description: "Primo Slam della stagione a Melbourne." });
    out.push({ slug: "ao-paolini", time: "03:00", sportId: "tennis", competitionId: "slam", title: "Australian Open · match di Paolini", phase: "Melbourne", athleteIds: ["paolini"], italians: true, tv: tv("Eurosport", "HBO Max") });
    out.push({ slug: "ao-musetti", time: "05:30", sportId: "tennis", competitionId: "slam", title: "Australian Open · match di Musetti", phase: "Melbourne", athleteIds: ["musetti"], italians: true, tv: tv("Eurosport", "HBO Max") });
  }
  if (m >= 2 && m <= 10 && w >= 1 && w <= 6) {
    out.push({ slug: "atp-torneo", time: "13:00", sportId: "tennis", competitionId: m === 3 || m === 4 || m === 5 || m === 8 || m === 10 ? "masters-1000" : "atp-500", title: "Torneo ATP · match di Sinner", athleteIds: ["sinner"], italians: true, tv: tv("Sky Sport", "SuperTennis") });
  }

  // Motori (marzo–novembre, weekend alterni)
  const f1Week = Math.floor(daysBetween(SEASON_START, mondayOf(key)) / 7) % 2 === 0;
  if (m >= 3 && m <= 11 && f1Week) {
    if (w === 6) out.push({ slug: "f1-quali", time: "16:00", sportId: "f1", competitionId: "f1-gp", title: "Gran Premio · qualifiche", athleteIds: ["antonelli"], italians: true, tv: tv("Sky Sport F1", "TV8"), tier: 1 });
    if (w === 0) out.push({ slug: "f1-gara", time: "15:00", sportId: "f1", competitionId: "f1-gp", title: "Gran Premio · gara", athleteIds: ["antonelli"], italians: true, tv: tv("Sky Sport F1", "TV8") });
  }
  if (m >= 3 && m <= 11 && !f1Week) {
    if (w === 6) out.push({ slug: "motogp-sprint", time: "15:00", sportId: "motogp", competitionId: "motogp-gp", title: "Gran Premio · Sprint", athleteIds: ["bagnaia", "bezzecchi"], italians: true, tv: tv("Sky Sport MotoGP", "TV8") });
    if (w === 0) out.push({ slug: "motogp-gara", time: "14:00", sportId: "motogp", competitionId: "motogp-gp", title: "Gran Premio · gara", athleteIds: ["bagnaia", "bezzecchi"], italians: true, tv: tv("Sky Sport MotoGP", "TV8") });
  }

  // Ciclismo
  if (m === 5 && d <= 31 && d >= 9) out.push({ slug: "giro", time: "13:00", sportId: "ciclismo", competitionId: "grandi-giri", title: `Giro d'Italia · ${d - 8}ª tappa`, athleteIds: ["ganna", "milan-jonathan"], italians: true, tv: tv("Rai 2", "Eurosport") });
  if (m === 7 && d >= 4 && d <= 26) out.push({ slug: "tour", time: "13:00", sportId: "ciclismo", competitionId: "grandi-giri", title: `Tour de France · ${d - 3}ª tappa`, athleteIds: ["pogacar", "milan-jonathan"], italians: true, tv: tv("Rai 2", "Eurosport") });
  if (m === 10 && d === 10) out.push({ slug: "lombardia", time: "10:30", sportId: "ciclismo", competitionId: "monumenti", title: "Il Lombardia", athleteIds: ["pogacar"], italians: true, tv: tv("Rai 2", "Eurosport"), description: "La classica delle foglie morte, ultimo Monumento della stagione." });
  if ((m === 12 || m === 1) && w === 0) out.push({ slug: "ciclocross", time: "14:30", sportId: "ciclismo", competitionId: "ciclocross", title: "Coppa del Mondo di ciclocross", italians: true, tv: tv("Eurosport") });

  // Atletica: Europei di cross (seconda domenica di dicembre)
  if (m === 12 && w === 0 && d >= 8 && d <= 14) {
    out.push({ slug: "europei-cross", time: "10:00", sportId: "atletica", competitionId: "cross-europei", title: "Europei di cross", athleteIds: ["battocletti"], italians: true, tv: tv("Rai Sport"), description: "Gli Europei di corsa campestre: l'Italia punta sulle sue mezzofondiste." });
  }
  // Scherma: Coppa del Mondo nei weekend di gennaio
  if (m === 1 && (w === 6 || w === 0) && d >= 9) {
    out.push({ slug: "cdm-scherma", time: "15:00", sportId: "scherma", competitionId: "cdm-scherma", title: "Coppa del Mondo · fioretto", athleteIds: ["macchi", "errigo"], italians: true, tv: tv("Rai Sport") });
  }
  return out;
}

/* ---------- API ---------- */
const cache = new Map<string, SportEvent[]>();

export function eventsOfDay(key: string): SportEvent[] {
  const hit = cache.get(key);
  if (hit) return hit;
  const drafts = [...calcio(key), ...invernali(key), ...squadre(key), ...individuali(key)];
  const events = drafts
    .map(({ time, slug, ...rest }) => ({
      ...rest,
      id: `${key}--${slug.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
      start: romeDate(key, time).toISOString(),
    }))
    .sort((a, b) => a.start.localeCompare(b.start));
  if (cache.size > 400) cache.clear();
  cache.set(key, events);
  return events;
}

export function eventsInRange(from: string, days: number): SportEvent[] {
  const out: SportEvent[] = [];
  for (let i = 0; i < days; i++) out.push(...eventsOfDay(addDays(from, i)));
  return out;
}

export function eventById(id: string): SportEvent | undefined {
  const key = id.split("--")[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return undefined;
  return eventsOfDay(key).find((e) => e.id === id);
}


