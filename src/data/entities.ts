import type { Athlete, Team, TeamCategory } from "@/lib/types";
import real from "../../data/catalog.json";

const t = (
  id: string,
  name: string,
  short: string,
  sportId: string,
  color: string,
  category: TeamCategory = "maschile",
  italian = true,
  italyNational = false,
): Team => ({ id, kind: "team", name, short, sportId, category, color, italian, italyNational });

const a = (id: string, name: string, sportId: string, italian = true): Athlete => ({
  id,
  kind: "athlete",
  name,
  sportId,
  italian,
});

export const TEAMS: Team[] = [
  // Calcio · Serie A
  t("fiorentina", "Fiorentina", "FIO", "calcio", "#5B2A86"),
  t("inter", "Inter", "INT", "calcio", "#0B3D91"),
  t("milan", "Milan", "MIL", "calcio", "#C8102E"),
  t("juventus", "Juventus", "JUV", "calcio", "#1C1C1C"),
  t("napoli", "Napoli", "NAP", "calcio", "#12A0D7"),
  t("roma", "Roma", "ROM", "calcio", "#8E1F2F"),
  t("lazio", "Lazio", "LAZ", "calcio", "#87D8F7"),
  t("atalanta", "Atalanta", "ATA", "calcio", "#1E71B8"),
  t("bologna", "Bologna", "BOL", "calcio", "#A21C26"),
  t("torino", "Torino", "TOR", "calcio", "#8A1538"),
  t("genoa", "Genoa", "GEN", "calcio", "#A6192E"),
  t("udinese", "Udinese", "UDI", "calcio", "#2B2B2B"),
  // Calcio · giovanili e femminili
  t("fiorentina-primavera", "Fiorentina Primavera", "FIO", "calcio", "#5B2A86", "giovanile"),
  t("inter-primavera", "Inter Primavera", "INT", "calcio", "#0B3D91", "giovanile"),
  t("roma-primavera", "Roma Primavera", "ROM", "calcio", "#8E1F2F", "giovanile"),
  t("juventus-primavera", "Juventus Primavera", "JUV", "calcio", "#1C1C1C", "giovanile"),
  t("fiorentina-femminile", "Fiorentina Femminile", "FIO", "calcio", "#5B2A86", "femminile"),
  t("juventus-women", "Juventus Women", "JUV", "calcio", "#1C1C1C", "femminile"),
  t("roma-femminile", "Roma Femminile", "ROM", "calcio", "#8E1F2F", "femminile"),
  t("inter-women", "Inter Women", "INT", "calcio", "#0B3D91", "femminile"),
  // Calcio · estere
  t("real-madrid", "Real Madrid", "RMA", "calcio", "#FEBE10", "maschile", false),
  t("bayern", "Bayern Monaco", "BAY", "calcio", "#DC052D", "maschile", false),
  t("liverpool", "Liverpool", "LIV", "calcio", "#C8102E", "maschile", false),
  t("psg", "Paris Saint-Germain", "PSG", "calcio", "#004170", "maschile", false),
  t("arsenal", "Arsenal", "ARS", "calcio", "#EF0107", "maschile", false),
  t("barcellona", "Barcellona", "BAR", "calcio", "#A50044", "maschile", false),

  // Nazionali italiane
  t("italia-calcio", "Italia", "ITA", "calcio", "#0066CC", "maschile", true, true),
  t("italia-calcio-f", "Italia femminile", "ITA", "calcio", "#0066CC", "femminile", true, true),
  t("italia-volley", "Italia volley", "ITA", "volley", "#0066CC", "maschile", true, true),
  t("italia-volley-f", "Italia volley femminile", "ITA", "volley", "#0066CC", "femminile", true, true),
  t("italia-basket", "Italia basket", "ITA", "basket", "#0066CC", "maschile", true, true),
  t("italia-rugby", "Italia rugby", "ITA", "rugby", "#0066CC", "maschile", true, true),
  t("italia-pallanuoto", "Settebello", "ITA", "pallanuoto", "#0066CC", "maschile", true, true),

  // Basket
  t("olimpia-milano", "Olimpia Milano", "MIL", "basket", "#E2001A"),
  t("virtus-bologna", "Virtus Bologna", "VIR", "basket", "#1C1C1C"),
  t("venezia-basket", "Reyer Venezia", "VEN", "basket", "#8B1E3F"),
  t("trento-basket", "Trento", "TRE", "basket", "#003E7E"),
  t("real-madrid-basket", "Real Madrid", "RMA", "basket", "#5D3A9B", "maschile", false),
  t("fenerbahce", "Fenerbahçe", "FEN", "basket", "#FFED00", "maschile", false),
  // Volley
  t("perugia-volley", "Perugia", "PER", "volley", "#C8102E"),
  t("trento-volley", "Trento", "TRE", "volley", "#F7C600"),
  t("civitanova", "Civitanova", "CIV", "volley", "#E2001A"),
  t("piacenza-volley", "Piacenza", "PIA", "volley", "#1C3F94"),
  t("conegliano", "Conegliano", "CON", "volley", "#7B1F3A", "femminile"),
  t("milano-volley-f", "Milano", "MIL", "volley", "#1E2D45", "femminile"),
  // Rugby
  t("benetton", "Benetton Treviso", "BEN", "rugby", "#007A3D"),
  t("zebre", "Zebre Parma", "ZEB", "rugby", "#1C1C1C"),
  t("leinster", "Leinster", "LEI", "rugby", "#0A3A7A", "maschile", false),
  t("tolosa", "Tolosa", "TOU", "rugby", "#C8102E", "maschile", false),
  // Pallanuoto
  t("pro-recco", "Pro Recco", "REC", "pallanuoto", "#1C3F94"),
  // Motori: le scuderie corrono ogni gara, seguirle = seguire tutto il campionato
  { ...t("ferrari", "Ferrari", "FER", "f1", "#DC0000"), allEvents: true },
  { ...t("ducati", "Ducati (MotoGP)", "DUC", "motogp", "#CC0000"), allEvents: true },
  { ...t("aprilia", "Aprilia (MotoGP)", "APR", "motogp", "#111111"), allEvents: true },
  { ...t("vr46", "Pertamina VR46", "VR46", "motogp", "#F5E600"), allEvents: true },
  { ...t("ducati-sbk", "Ducati (Superbike)", "DUC", "superbike", "#CC0000"), allEvents: true },
];

export const ATHLETES: Athlete[] = [
  a("sinner", "Jannik Sinner", "tennis"),
  a("musetti", "Lorenzo Musetti", "tennis"),
  a("paolini", "Jasmine Paolini", "tennis"),
  a("cobolli", "Flavio Cobolli", "tennis"),
  a("alcaraz", "Carlos Alcaraz", "tennis", false),
  a("antonelli", "Andrea Kimi Antonelli", "f1"),
  a("bagnaia", "Francesco Bagnaia", "motogp"),
  a("bezzecchi", "Marco Bezzecchi", "motogp"),
  a("ganna", "Filippo Ganna", "ciclismo"),
  a("milan-jonathan", "Jonathan Milan", "ciclismo"),
  a("pogacar", "Tadej Pogačar", "ciclismo", false),
  a("elisa-longo-borghini", "Elisa Longo Borghini", "ciclismo"),
  a("brignone", "Federica Brignone", "sci-alpino"),
  a("goggia", "Sofia Goggia", "sci-alpino"),
  a("paris", "Dominik Paris", "sci-alpino"),
  a("vittozzi", "Lisa Vittozzi", "biathlon"),
  a("giacomel", "Tommaso Giacomel", "biathlon"),
  a("pellegrino", "Federico Pellegrino", "sci-fondo"),
  a("tamberi", "Gianmarco Tamberi", "atletica"),
  a("furlani", "Mattia Furlani", "atletica"),
  a("battocletti", "Nadia Battocletti", "atletica"),
  a("larissa-iapichino", "Larissa Iapichino", "atletica"),
  a("ceccon", "Thomas Ceccon", "nuoto"),
  a("sara-curtis", "Sara Curtis", "nuoto"),
  a("simona-quadarella", "Simona Quadarella", "nuoto"),
  a("pilato", "Benedetta Pilato", "nuoto"),
  a("paltrinieri", "Gregorio Paltrinieri", "nuoto"),
  a("macchi", "Filippo Macchi", "scherma"),
  a("errigo", "Arianna Errigo", "scherma"),
  a("paola-egonu", "Paola Egonu", "volley"),
];

const teamIds = new Set(TEAMS.map((x) => x.id));
for (const x of real.teams as Team[]) if (!teamIds.has(x.id)) TEAMS.push(x);
const athleteIds = new Set(ATHLETES.map((x) => x.id));
for (const x of real.athletes as Athlete[]) if (!athleteIds.has(x.id)) ATHLETES.push(x);

export const TEAM_BY_ID: Record<string, Team> = Object.fromEntries(TEAMS.map((x) => [x.id, x]));
export const ATHLETE_BY_ID: Record<string, Athlete> = Object.fromEntries(ATHLETES.map((x) => [x.id, x]));
