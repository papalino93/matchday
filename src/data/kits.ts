/**
 * Colori sociali dei club (non i loghi, che sono marchi registrati): bastano a riconoscere
 * la squadra a colpo d'occhio. Le squadre Primavera e femminili usano quelli del club.
 */
export type Kit = { p: "stripes" | "halves" | "solid" | "hoops" | "sash"; c: [string, string] };

const K = (p: Kit["p"], a: string, b: string): Kit => ({ p, c: [a, b] });

export const KITS: Record<string, Kit> = {
  // Serie A
  inter: K("stripes", "#0B4EA2", "#111111"),
  milan: K("stripes", "#D0021B", "#111111"),
  juventus: K("stripes", "#111111", "#FFFFFF"),
  atalanta: K("stripes", "#1E63B0", "#111111"),
  fiorentina: K("solid", "#5B2A86", "#FFFFFF"),
  roma: K("halves", "#8E1F2F", "#F0BC42"),
  lazio: K("sash", "#8AC6EA", "#FFFFFF"),
  napoli: K("solid", "#1D8FD6", "#FFFFFF"),
  bologna: K("stripes", "#A41E34", "#1A2B57"),
  torino: K("solid", "#7B1E1E", "#FFFFFF"),
  genoa: K("halves", "#A41E34", "#1A2B57"),
  udinese: K("stripes", "#111111", "#FFFFFF"),
  cagliari: K("halves", "#A41E34", "#1A2B57"),
  lecce: K("stripes", "#F7D417", "#C8102E"),
  sassuolo: K("stripes", "#00A650", "#111111"),
  como: K("solid", "#1F4E99", "#FFFFFF"),
  parma: K("halves", "#F7D417", "#1A3E8C"),
  verona: K("halves", "#1A3E8C", "#F7D417"),
  monza: K("halves", "#D0021B", "#FFFFFF"),
  venezia: K("stripes", "#111111", "#F26522"),
  palermo: K("halves", "#F4A6C0", "#111111"),
  frosinone: K("halves", "#F7D417", "#1A3E8C"),
  cremonese: K("stripes", "#D0021B", "#9AA3AD"),
  pisa: K("stripes", "#111111", "#1A3E8C"),
  empoli: K("solid", "#1C5FB8", "#FFFFFF"),
  sampdoria: K("hoops", "#1C5FB8", "#FFFFFF"),
  // Basket, volley, rugby, pallanuoto
  "olimpia-milano": K("solid", "#D0021B", "#FFFFFF"),
  "virtus-bologna": K("halves", "#111111", "#FFFFFF"),
  "venezia-basket": K("halves", "#8E1F2F", "#F0BC42"),
  "trento-basket": K("solid", "#0B3D91", "#FFFFFF"),
  "trento-volley": K("halves", "#F7D417", "#1A3E8C"),
  "real-madrid-basket": K("solid", "#FFFFFF", "#D4AF37"),
  fenerbahce: K("stripes", "#FFED00", "#002A5C"),
  "perugia-volley": K("solid", "#D0021B", "#FFFFFF"),
  civitanova: K("halves", "#D0021B", "#FFFFFF"),
  "lube-civitanova-volley": K("halves", "#D0021B", "#FFFFFF"),
  "piacenza-volley": K("halves", "#D0021B", "#1A3E8C"),
  conegliano: K("halves", "#C8102E", "#FFFFFF"),
  "modena-volley": K("solid", "#F7D417", "#1A3E8C"),
  benetton: K("solid", "#1A6B3C", "#FFFFFF"),
  "benetton-rugby": K("solid", "#1A6B3C", "#FFFFFF"),
  zebre: K("stripes", "#111111", "#FFFFFF"),
  leinster: K("solid", "#1F4E99", "#FFFFFF"),
  tolosa: K("solid", "#C8102E", "#111111"),
  "pro-recco": K("hoops", "#1A3E8C", "#FFFFFF"),
  // Europa
  "real-madrid": K("solid", "#FFFFFF", "#D4AF37"),
  barcellona: K("stripes", "#A50044", "#004D98"),
  bayern: K("solid", "#DC052D", "#FFFFFF"),
  psg: K("solid", "#004170", "#DA291C"),
  liverpool: K("solid", "#C8102E", "#FFFFFF"),
  arsenal: K("solid", "#EF0107", "#FFFFFF"),
  ajax: K("halves", "#FFFFFF", "#D2122E"),
  "stella-rossa": K("stripes", "#D2122E", "#FFFFFF"),
  panathinaikos: K("solid", "#007A3D", "#FFFFFF"),
  brighton: K("stripes", "#0057B8", "#FFFFFF"),
  "real-sociedad": K("stripes", "#0067B1", "#FFFFFF"),
  lilla: K("solid", "#E01E13", "#FFFFFF"),
  getafe: K("solid", "#005999", "#FFFFFF"),
  trabzonspor: K("stripes", "#7B1E3A", "#4AA3DF"),
  ferencvaros: K("stripes", "#1B8A3E", "#FFFFFF"),
  "aek-atene": K("solid", "#F7D417", "#111111"),
};

/** Kit di una squadra (anche Primavera/femminile del club). */
export function kitOf(id?: string): Kit | null {
  if (!id) return null;
  return KITS[id] ?? KITS[id.replace(/-(primavera|femminile|women)$/, "")] ?? null;
}

export function kitBackground(k: Kit): string {
  const [a, b] = k.c;
  switch (k.p) {
    case "stripes":
      return `repeating-linear-gradient(90deg, ${a} 0 18%, ${b} 18% 36%)`;
    case "hoops":
      return `repeating-linear-gradient(180deg, ${a} 0 22%, ${b} 22% 44%)`;
    case "halves":
      return `linear-gradient(90deg, ${a} 50%, ${b} 50%)`;
    case "sash":
      return `linear-gradient(135deg, ${a} 40%, ${b} 40% 58%, ${a} 58%)`;
    default:
      return a;
  }
}
