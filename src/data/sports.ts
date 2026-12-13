import type { Sport, SportGroup } from "@/lib/types";

export const SPORT_GROUPS: { id: SportGroup; label: string }[] = [
  { id: "popolari", label: "I più seguiti" },
  { id: "estivi", label: "Olimpici estivi · LA 2028" },
  { id: "invernali", label: "Olimpici invernali" },
  { id: "altri", label: "Altri sport" },
];

export const SPORTS: Sport[] = [
  // I più seguiti
  { id: "calcio", name: "Calcio", emoji: "⚽", group: "popolari", olympic: "summer" },
  { id: "tennis", name: "Tennis", emoji: "🎾", group: "popolari", olympic: "summer" },
  { id: "f1", name: "Formula 1", emoji: "🏎️", group: "popolari" },
  { id: "motogp", name: "MotoGP", emoji: "🏍️", group: "popolari" },
  { id: "ciclismo", name: "Ciclismo", emoji: "🚴", group: "popolari", olympic: "summer" },
  { id: "basket", name: "Basket", emoji: "🏀", group: "popolari", olympic: "summer" },
  { id: "volley", name: "Volley", emoji: "🏐", group: "popolari", olympic: "summer" },
  { id: "sci-alpino", name: "Sci alpino", emoji: "⛷️", group: "popolari", olympic: "winter" },
  { id: "rugby", name: "Rugby", emoji: "🏉", group: "popolari", olympic: "summer" },

  // Olimpici estivi
  { id: "atletica", name: "Atletica", emoji: "🏃", group: "estivi", olympic: "summer" },
  { id: "nuoto", name: "Nuoto", emoji: "🏊", group: "estivi", olympic: "summer" },
  { id: "tuffi", name: "Tuffi", emoji: "🤸", group: "estivi", olympic: "summer" },
  { id: "pallanuoto", name: "Pallanuoto", emoji: "🤽", group: "estivi", olympic: "summer" },
  { id: "nuoto-artistico", name: "Nuoto artistico", emoji: "🩱", group: "estivi", olympic: "summer" },
  { id: "scherma", name: "Scherma", emoji: "🤺", group: "estivi", olympic: "summer" },
  { id: "ginnastica", name: "Ginnastica", emoji: "🤸‍♀️", group: "estivi", olympic: "summer" },
  { id: "canottaggio", name: "Canottaggio", emoji: "🚣", group: "estivi", olympic: "summer" },
  { id: "canoa", name: "Canoa", emoji: "🛶", group: "estivi", olympic: "summer" },
  { id: "vela", name: "Vela", emoji: "⛵", group: "estivi", olympic: "summer" },
  { id: "judo", name: "Judo", emoji: "🥋", group: "estivi", olympic: "summer" },
  { id: "taekwondo", name: "Taekwondo", emoji: "🦵", group: "estivi", olympic: "summer" },
  { id: "lotta", name: "Lotta", emoji: "🤼", group: "estivi", olympic: "summer" },
  { id: "pugilato", name: "Pugilato", emoji: "🥊", group: "estivi", olympic: "summer" },
  { id: "sollevamento-pesi", name: "Sollevamento pesi", emoji: "🏋️", group: "estivi", olympic: "summer" },
  { id: "tiro", name: "Tiro a segno e a volo", emoji: "🎯", group: "estivi", olympic: "summer" },
  { id: "tiro-con-arco", name: "Tiro con l'arco", emoji: "🏹", group: "estivi", olympic: "summer" },
  { id: "equitazione", name: "Equitazione", emoji: "🏇", group: "estivi", olympic: "summer" },
  { id: "pentathlon", name: "Pentathlon moderno", emoji: "🎖️", group: "estivi", olympic: "summer" },
  { id: "triathlon", name: "Triathlon", emoji: "🏊‍♂️", group: "estivi", olympic: "summer" },
  { id: "pallamano", name: "Pallamano", emoji: "🤾", group: "estivi", olympic: "summer" },
  { id: "hockey-prato", name: "Hockey su prato", emoji: "🏑", group: "estivi", olympic: "summer" },
  { id: "badminton", name: "Badminton", emoji: "🏸", group: "estivi", olympic: "summer" },
  { id: "tennistavolo", name: "Tennistavolo", emoji: "🏓", group: "estivi", olympic: "summer" },
  { id: "golf", name: "Golf", emoji: "⛳", group: "estivi", olympic: "summer" },
  { id: "arrampicata", name: "Arrampicata", emoji: "🧗", group: "estivi", olympic: "summer" },
  { id: "skateboard", name: "Skateboard", emoji: "🛹", group: "estivi", olympic: "summer" },
  { id: "surf", name: "Surf", emoji: "🏄", group: "estivi", olympic: "summer" },
  { id: "baseball", name: "Baseball e softball", emoji: "⚾", group: "estivi", olympic: "summer" },
  { id: "cricket", name: "Cricket", emoji: "🏏", group: "estivi", olympic: "summer" },
  { id: "flag-football", name: "Flag football", emoji: "🏈", group: "estivi", olympic: "summer" },
  { id: "lacrosse", name: "Lacrosse", emoji: "🥍", group: "estivi", olympic: "summer" },
  { id: "squash", name: "Squash", emoji: "🎾", group: "estivi", olympic: "summer" },

  // Olimpici invernali
  { id: "biathlon", name: "Biathlon", emoji: "🎯", group: "invernali", olympic: "winter" },
  { id: "sci-fondo", name: "Sci di fondo", emoji: "🎿", group: "invernali", olympic: "winter" },
  { id: "salto", name: "Salto con gli sci", emoji: "🪂", group: "invernali", olympic: "winter" },
  { id: "combinata-nordica", name: "Combinata nordica", emoji: "🎿", group: "invernali", olympic: "winter" },
  { id: "freestyle", name: "Freestyle", emoji: "⛷️", group: "invernali", olympic: "winter" },
  { id: "snowboard", name: "Snowboard", emoji: "🏂", group: "invernali", olympic: "winter" },
  { id: "pattinaggio-figura", name: "Pattinaggio di figura", emoji: "⛸️", group: "invernali", olympic: "winter" },
  { id: "pattinaggio-velocita", name: "Pattinaggio di velocità", emoji: "⛸️", group: "invernali", olympic: "winter" },
  { id: "short-track", name: "Short track", emoji: "⛸️", group: "invernali", olympic: "winter" },
  { id: "hockey-ghiaccio", name: "Hockey su ghiaccio", emoji: "🏒", group: "invernali", olympic: "winter" },
  { id: "curling", name: "Curling", emoji: "🥌", group: "invernali", olympic: "winter" },
  { id: "bob", name: "Bob", emoji: "🛷", group: "invernali", olympic: "winter" },
  { id: "slittino", name: "Slittino", emoji: "🛷", group: "invernali", olympic: "winter" },
  { id: "skeleton", name: "Skeleton", emoji: "🛷", group: "invernali", olympic: "winter" },
  { id: "sci-alpinismo", name: "Sci alpinismo", emoji: "🏔️", group: "invernali", olympic: "winter" },

  // Altri
  { id: "rally-raid", name: "Rally raid", emoji: "🏁", group: "altri" },
  { id: "multisport", name: "Multisport", emoji: "🏟️", group: "altri" },
  { id: "superbike", name: "Superbike", emoji: "🏍️", group: "altri" },
  { id: "padel", name: "Padel", emoji: "🎾", group: "altri" },
  { id: "freccette", name: "Freccette", emoji: "🎯", group: "altri" },
  { id: "football-americano", name: "Football americano", emoji: "🏈", group: "altri" },
];

/** I più seguiti in Italia, in quest'ordine; poi tutti gli altri dalla A alla Z. */
export const TOP_SPORT_IDS = ["calcio", "tennis", "f1", "motogp", "ciclismo", "volley"];
export const TOP_SPORTS: Sport[] = TOP_SPORT_IDS.map((id) => SPORTS.find((s) => s.id === id)!);
export const OTHER_SPORTS: Sport[] = SPORTS.filter((s) => !TOP_SPORT_IDS.includes(s.id)).sort((a, b) =>
  a.name.localeCompare(b.name, "it"),
);

export const SPORT_BY_ID: Record<string, Sport> = Object.fromEntries(
  SPORTS.map((s) => [s.id, s]),
);

export function sportOf(id: string): Sport {
  return SPORT_BY_ID[id] ?? { id, name: id, emoji: "🏅", group: "altri" };
}

/** Il nome dello sport dentro una frase: «sci alpino», ma «MotoGP» resta com'è. */
export function sportInText(name: string): string {
  return /\p{Lu}/u.test(name.slice(1)) ? name : name.toLowerCase();
}
