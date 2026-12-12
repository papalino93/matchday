import { TEAM_BY_ID } from "@/data/entities";

/** Nome italiano del paese → codice della bandiera (file in /public/flags, da flag-icons, licenza MIT). */
const COUNTRIES: Record<string, string> = {
  italia: "it", settebello: "it", setterosa: "it",
  albania: "al", algeria: "dz", andorra: "ad", "arabia saudita": "sa", argentina: "ar", australia: "au", austria: "at",
  belgio: "be", "bosnia ed erzegovina": "ba", "bosnia erzegovina": "ba", brasile: "br", bulgaria: "bg",
  camerun: "cm", canada: "ca", "capo verde": "cv", cile: "cl", cina: "cn", cipro: "cy", colombia: "co",
  "corea del sud": "kr", "costa d'avorio": "ci", croazia: "hr", danimarca: "dk", ecuador: "ec", egitto: "eg",
  estonia: "ee", figi: "fj", filippine: "ph", finlandia: "fi", francia: "fr", galles: "gb-wls", georgia: "ge",
  germania: "de", ghana: "gh", giappone: "jp", grecia: "gr", "hong kong": "hk", inghilterra: "gb-eng", iran: "ir",
  irlanda: "ie", "irlanda del nord": "gb-nir", islanda: "is", israele: "il", kazakistan: "kz", kosovo: "xk",
  lettonia: "lv", lituania: "lt", lussemburgo: "lu", "macedonia del nord": "mk", malta: "mt", marocco: "ma",
  messico: "mx", montenegro: "me", nigeria: "ng", norvegia: "no", "nuova zelanda": "nz", "paesi bassi": "nl",
  olanda: "nl", paraguay: "py", "perù": "pe", polonia: "pl", portogallo: "pt", "repubblica ceca": "cz",
  cechia: "cz", romania: "ro", samoa: "ws", scozia: "gb-sct", senegal: "sn", serbia: "rs", slovacchia: "sk",
  slovenia: "si", spagna: "es", "stati uniti": "us", usa: "us", sudafrica: "za", svezia: "se", svizzera: "ch",
  tonga: "to", tunisia: "tn", turchia: "tr", ucraina: "ua", ungheria: "hu", uruguay: "uy", venezuela: "ve",
};

export const FLAG_CODES = [...new Set(Object.values(COUNTRIES))];

const SUFFIX = /\s+(u\s?\d{2}|under\s?\d{2}|femminile|women|maschile|volley|basket|rugby|pallanuoto|pallamano|hockey|calcio)$/i;

/** Codice bandiera se la squadra è una nazionale («Spagna U17», «Italia volley femminile»…). */
export function flagOf(teamId?: string): string | null {
  const t = teamId ? TEAM_BY_ID[teamId] : undefined;
  if (!t) return null;
  if (t.italyNational) return "it";
  let n = t.name.trim().toLowerCase();
  for (let i = 0; i < 4 && SUFFIX.test(n); i++) n = n.replace(SUFFIX, "");
  return COUNTRIES[n] ?? null;
}
