/** Tutte le date vengono mostrate in ora italiana. */
export const TZ = "Europe/Rome";

const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function romeParts(d: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour),
    mi: Number(p.minute),
    s: Number(p.second),
  };
}

/** Offset di Roma rispetto a UTC, in minuti, nell'istante dato. */
function romeOffsetMinutes(d: Date): number {
  const p = romeParts(d);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
  return Math.round((asUtc - d.getTime()) / 60000);
}

/** Crea una data da un orario locale italiano ("2026-12-12", "20:45"). */
export function romeDate(dayKey: string, hhmm: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const off = romeOffsetMinutes(new Date(guess));
  const first = new Date(guess - off * 60000);
  // ricontrolla a cavallo del cambio d'ora
  const off2 = romeOffsetMinutes(first);
  return off2 === off ? first : new Date(guess - off2 * 60000);
}

/** Chiave del giorno in ora italiana: "YYYY-MM-DD". */
export function dayKey(d: Date): string {
  const p = romeParts(d);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n, 12));
  return dt.toISOString().slice(0, 10);
}

/** 0 = domenica … 6 = sabato, per una chiave giorno. */
export function weekday(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
}

export function isWeekend(key: string): boolean {
  const w = weekday(key);
  return w === 0 || w === 6;
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

const WD_SHORT = ["DOM", "LUN", "MAR", "MER", "GIO", "VEN", "SAB"];
const WD_LONG = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
const MONTHS = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];

export function weekdayShort(key: string) {
  return WD_SHORT[weekday(key)];
}
export function weekdayLong(key: string) {
  return WD_LONG[weekday(key)];
}
export function monthName(m: number) {
  return MONTHS[m - 1];
}
export function dayNum(key: string) {
  return Number(key.slice(8, 10));
}

/** "21 feb" */
export function shortDay(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

/** "Sabato 12 dicembre" */
export function longDate(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${weekdayLong(key)} ${d} ${MONTHS[m - 1]}`;
}

/** Data lunga, con l'anno quando non è quello di riferimento (di solito oggi). */
export function longDateY(key: string, ref: string): string {
  return key.slice(0, 4) === ref.slice(0, 4) ? longDate(key) : `${longDate(key)} ${key.slice(0, 4)}`;
}

/** "20:45" in ora italiana. */
export function hhmm(iso: string): string {
  const p = romeParts(new Date(iso));
  return `${String(p.h).padStart(2, "0")}:${String(p.mi).padStart(2, "0")}`;
}

/** Etichetta relativa: Oggi, Domani, Ieri o data lunga. */
export function relativeLabel(key: string, today: string): string {
  const n = daysBetween(today, key);
  if (n === 0) return "Oggi";
  if (n === 1) return "Domani";
  if (n === -1) return "Ieri";
  return longDate(key);
}

export function isValidDayKey(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
}
