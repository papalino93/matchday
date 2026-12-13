import type { Competition, Tier } from "@/lib/types";
import { SPORTS, sportInText } from "./sports";
import real from "../../data/catalog.json";

const c = (id: string, name: string, sportId: string | null, tier: Tier, short?: string): Competition => ({
  id,
  name,
  sportId,
  tier,
  short,
});

/** Competizioni curate a mano, con la loro fascia. */
const CURATED: Competition[] = [
  // Multi-sport
  c("olimpiadi-la-2028", "Olimpiadi Los Angeles 2028", null, 3, "LA 2028"),
  c("olimpiadi-invernali-2030", "Olimpiadi invernali Alpi francesi 2030", null, 3, "Alpi 2030"),

  // Calcio
  c("serie-a", "Serie A", "calcio", 1),
  c("coppa-italia", "Coppa Italia", "calcio", 1),
  c("champions-league", "Champions League", "calcio", 2, "Champions"),
  c("europa-league", "Europa League", "calcio", 1),
  c("conference-league", "Conference League", "calcio", 1, "Conference"),
  c("primavera-1", "Primavera 1", "calcio", 1),
  c("serie-a-femminile", "Serie A Femminile", "calcio", 1),
  c("mondiale-calcio-femminile", "Mondiale femminile", "calcio", 3),
  c("nazionale-calcio", "Qualificazioni e Nations League", "calcio", 2),
  c("premier-league", "Premier League", "calcio", 1),
  c("liga", "LaLiga", "calcio", 1),

  // Tennis
  c("slam", "Tornei del Grande Slam", "tennis", 2, "Slam"),
  c("atp-finals", "ATP Finals", "tennis", 2),
  c("davis-cup", "Coppa Davis · fase finale", "tennis", 2),
  c("masters-1000", "Masters 1000", "tennis", 1),
  c("atp-500", "ATP 500 e 250", "tennis", 1),
  c("united-cup", "United Cup", "tennis", 1),

  // Motori
  c("f1-gp", "Formula 1 · Gran Premi", "f1", 2, "F1"),
  c("motogp-gp", "MotoGP · Gran Premi", "motogp", 2, "MotoGP"),
  c("wsbk", "Mondiale Superbike", "superbike", 1, "Superbike"),

  // Ciclismo
  c("grandi-giri", "Grandi giri · Giro, Tour, Vuelta", "ciclismo", 2),
  c("monumenti", "Classiche Monumento (Sanremo, Fiandre, Roubaix, Liegi, Lombardia)", "ciclismo", 2, "Monumenti"),
  c("world-tour", "Altre corse WorldTour", "ciclismo", 1),
  c("ciclocross", "Coppa del Mondo di ciclocross", "ciclismo", 1),

  // Basket
  c("lba", "Serie A basket (LBA)", "basket", 1, "LBA"),
  c("eurolega", "Eurolega", "basket", 1),
  c("eurolega-f4", "Eurolega · Final Four", "basket", 2),
  c("nba", "NBA", "basket", 1),

  // Volley
  c("superlega", "Superlega", "volley", 1),
  c("serie-a1-femminile-volley", "Serie A1 femminile", "volley", 1, "A1 femminile"),
  c("champions-volley", "Champions League volley", "volley", 1),
  c("vnl", "Volleyball Nations League", "volley", 2, "VNL"),

  // Sci e invernali
  c("cdm-sci", "Coppa del Mondo di sci alpino", "sci-alpino", 1, "CdM"),
  c("cdm-biathlon", "Coppa del Mondo di biathlon", "biathlon", 1, "CdM"),
  c("cdm-fondo", "Coppa del Mondo di sci di fondo", "sci-fondo", 1, "CdM"),
  c("tour-de-ski", "Tour de Ski", "sci-fondo", 2),
  c("cdm-snowboard", "Coppa del Mondo di snowboard", "snowboard", 1, "CdM"),
  c("cdm-slittino", "Coppa del Mondo di slittino", "slittino", 1, "CdM"),
  c("grand-prix-pattinaggio", "Grand Prix di pattinaggio", "pattinaggio-figura", 1),
  c("cdm-short-track", "World Tour short track", "short-track", 1),

  // Rugby
  c("sei-nazioni", "Sei Nazioni", "rugby", 2),
  c("champions-cup-rugby", "Champions Cup", "rugby", 1),
  c("urc", "United Rugby Championship", "rugby", 1, "United Rugby"),
  c("test-match", "Test match autunnali", "rugby", 1),

  // Atletica e nuoto
  c("diamond-league", "Diamond League", "atletica", 1),
  c("cross-europei", "Europei di cross", "atletica", 2),
  c("mondiali-vasca-corta", "Mondiali in vasca corta", "nuoto", 2),
  c("europei-vasca-corta", "Europei in vasca corta", "nuoto", 2),
  c("settecolli", "Trofeo Settecolli", "nuoto", 1),

  // Altri
  c("cdm-scherma", "Coppa del Mondo di scherma", "scherma", 1, "CdM"),
  c("pallanuoto-serie-a", "Serie A1 pallanuoto", "pallanuoto", 1),
  c("nfl", "NFL", "football-americano", 1),
  c("premier-padel", "Premier Padel", "padel", 1),
  c("mondiali-freccette", "Mondiali di freccette PDC", "freccette", 3, "Mondiali PDC"),
  c("premier-league-freccette", "Premier League di freccette", "freccette", 2, "Premier League Darts"),
  c("pdc-major", "Tornei major PDC", "freccette", 2, "Major PDC"),
  c("world-cup-freccette", "World Cup of Darts", "freccette", 2, "World Cup of Darts"),
];

/** Mondiali ed Europei generati per ogni sport (fascia ★★★). */
const NO_CHAMPIONSHIPS = new Set(["f1", "motogp", "superbike", "football-americano", "multisport", "rally-raid"]);
const curatedIds = new Set(CURATED.map((x) => x.id));
const GENERATED: Competition[] = SPORTS.filter((s) => !NO_CHAMPIONSHIPS.has(s.id))
  .flatMap((s) => [
    c(`mondiali-${s.id}`, `Mondiali di ${sportInText(s.name)}`, s.id, 3, "Mondiali"),
    c(`europei-${s.id}`, `Europei di ${sportInText(s.name)}`, s.id, 3, "Europei"),
  ])
  // una competizione curata con lo stesso id (es. "Mondiali di freccette PDC") vince su quella generata
  .filter((x) => !curatedIds.has(x.id));

const known = new Set([...CURATED, ...GENERATED].map((x) => x.id));
const EXTRA = (real.competitions as Competition[])
  .filter((x) => !known.has(x.id))
  // i nomi dalle ricerche a volte hanno il nome ufficiale tra parentesi: teniamo quello italiano
  .map((x) => ({ ...x, name: x.name.replace(/\s*\([^)]*\)/g, "").trim() || x.name }));

export const COMPETITIONS: Competition[] = [...CURATED, ...GENERATED, ...EXTRA];

export const COMPETITION_BY_ID: Record<string, Competition> = Object.fromEntries(
  COMPETITIONS.map((x) => [x.id, x]),
);

export function competitionsOfSport(sportId: string): Competition[] {
  return COMPETITIONS.filter((x) => x.sportId === sportId).sort((a, b) => b.tier - a.tier);
}

export function competitionOf(id: string): Competition {
  return COMPETITION_BY_ID[id] ?? { id, name: id, sportId: null, tier: 1 };
}

/** Nome breve che si capisce anche da solo: "CdM" diventa "CdM sci alpino", "CdM biathlon"… */
export function competitionShort(id: string): string {
  const c = competitionOf(id);
  if (c.short !== "CdM") return c.short ?? c.name;
  const sport = SPORTS.find((s) => s.id === c.sportId);
  return sport ? `CdM ${sportInText(sport.name)}` : c.name;
}
