/** Fascia di importanza di una competizione o di un singolo evento.
 *  3 = ★★★ Olimpiadi, Mondiali, Europei
 *  2 = ★★  grandi eventi del singolo sport (Slam, grandi giri, Monumenti, GP…)
 *  1 = ★   stagione regolare */
export type Tier = 1 | 2 | 3;

export type SportGroup = "popolari" | "estivi" | "invernali" | "altri";

export interface Sport {
  id: string;
  name: string;
  emoji: string;
  group: SportGroup;
  /** Presente nel programma olimpico (estivo LA 2028 o invernale). */
  olympic?: "summer" | "winter";
}

export interface Competition {
  id: string;
  name: string;
  /** Sport principale; null per eventi multi-sport (Olimpiadi). */
  sportId: string | null;
  tier: Tier;
  short?: string;
}

export type EntityKind = "team" | "athlete";
export type TeamCategory = "maschile" | "femminile" | "giovanile";

export interface Team {
  id: string;
  kind: "team";
  name: string;
  short: string;
  sportId: string;
  category: TeamCategory;
  /** Nazionale italiana. */
  italyNational?: boolean;
  italian: boolean;
  color: string;
  /** Scuderia/costruttore presente in ogni gara del campionato (Ferrari, Ducati, Aprilia…). */
  allEvents?: boolean;
}

export interface Athlete {
  id: string;
  kind: "athlete";
  name: string;
  sportId: string;
  italian: boolean;
}

export interface TvChannel {
  name: string;
  /** In chiaro (gratis). */
  free: boolean;
}

export interface SportEvent {
  id: string;
  sportId: string;
  competitionId: string;
  /** ISO UTC. */
  start: string;
  /** Titolo libero (gare individuali) o costruito da home/away. */
  title: string;
  phase?: string;
  homeId?: string;
  awayId?: string;
  athleteIds?: string[];
  /** Ci sono atleti o squadre italiane in gara. */
  italians: boolean;
  /** Evento di una nazionale italiana. */
  italyNational?: boolean;
  /** Orario non ancora fissato (start è a mezzogiorno indicativo). */
  timeTbd?: boolean;
  /** Data indicativa: si conosce solo il turno/weekend. */
  dateApprox?: boolean;
  /** Sovrascrive la fascia della competizione (es. Kitzbühel). */
  tier?: Tier;
  venue?: string;
  /** Fine prevista (ISO UTC) da programma ufficiale o fonte precisa. */
  end?: string;
  /** Da dove viene la fine prevista (es. «Programma ufficiale UCI»). */
  endNote?: string;
  tv: TvChannel[];
  /** Video ufficiali su YouTube da rivedere (edizione precedente, ultimo precedente). */
  videos?: { id: string; label: string; channel: string }[];
  description?: string;
  sources?: { label: string; url: string }[];
  result?: string;
  /** Resoconto a gara finita: poche righe su com'è andata (italiani in primo piano). */
  recap?: string;
  /** Gara che assegna posti per Los Angeles 2028: cosa c'è in palio. */
  laQual?: string;
  /** Momento caldo deciso dall'aggiornamento dei dati (es. "Ciccone in maglia rossa"). */
  hot?: string;
}
