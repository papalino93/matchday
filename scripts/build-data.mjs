#!/usr/bin/env node
/**
 * Unisce i file di ricerca in data/raw/*.json nel calendario data/events.json.
 * Uso: node scripts/build-data.mjs
 * - normalizza squadre e atleti negli id del catalogo (src/data/entities.ts)
 * - crea squadre, atleti e competizioni nuove quando servono
 * - converte data+ora italiane in ISO UTC, scarta duplicati
 */
import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data/raw");

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const slug = (s) => norm(s).replace(/ /g, "-");

/* ---------- Ora italiana → UTC ---------- */
const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
function offsetMin(d) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - d.getTime()) / 60000);
}
function romeISO(date, time) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const o1 = offsetMin(new Date(guess));
  const t = new Date(guess - o1 * 60000);
  const o2 = offsetMin(t);
  return new Date(guess - o2 * 60000).toISOString();
}

/** "Fiorentina Women" = "Fiorentina Femminile", "Como 1907" = "Como": stessa squadra. */
function teamKey(name) {
  return norm(name).replace(/\bwomen\b/g, "femminile").replace(/\b(18|19|20)\d\d\b/g, "").replace(/\s+/g, " ").trim();
}

/* ---------- Catalogo esistente (parse leggero dei sorgenti TS) ---------- */
const entSrc = readFileSync(join(ROOT, "src/data/entities.ts"), "utf8");
const teamByKey = new Map();
const teamIds = new Set();
for (const m of entSrc.matchAll(/t\("([^"]+)", "([^"]+)", "([^"]+)", "([^"]+)"/g)) {
  const [, id, name, , sport] = m;
  teamIds.add(id);
  teamByKey.set(`${sport}|${teamKey(name)}`, id);
}
const athleteByName = new Map();
const athleteIds = new Set();
for (const m of entSrc.matchAll(/a\("([^"]+)", "([^"]+)", "([^"]+)"/g)) {
  athleteIds.add(m[1]);
  athleteByName.set(norm(m[2]), m[1]);
}
const compSrc = readFileSync(join(ROOT, "src/data/competitions.ts"), "utf8");
const compIds = new Set([...compSrc.matchAll(/c\("([^"]+)"/g)].map((m) => m[1]));
const sportSrc = readFileSync(join(ROOT, "src/data/sports.ts"), "utf8");
const sportIds = new Set([...sportSrc.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
const NO_CHAMP = new Set(["f1", "motogp", "superbike", "football-americano", "multisport", "rally-raid"]);
for (const id of sportIds) if (!NO_CHAMP.has(id)) { compIds.add(`mondiali-${id}`); compIds.add(`europei-${id}`); }
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const sportNames = Object.fromEntries([...sportSrc.matchAll(/\{ id: "([^"]+)", name: "([^"]+)"/g)].map((m) => [m[1], m[2]]));

const DOMESTIC = /^(serie-a|primavera|serie-a-femminile|coppa-italia|supercoppa|lba|superlega|serie-a1|pallanuoto-serie-a|coppa-italia-femminile|supercoppa-femminile)/;
const PALETTE = ["#2B3E5E", "#1A4233", "#472624", "#5B2A86", "#0B3D91", "#8E1F2F", "#1C3F94", "#AD9665", "#3A3A3A", "#007A3D"];

const newTeams = new Map();
const newAthletes = new Map();
const newComps = new Map();
const warnings = [];

function teamId(name, sport, comp) {
  if (!name) return undefined;
  // "Napoli/Fiorentina", "Vincente quarto 1": non sono squadre vere, l'evento resta col solo titolo
  if (/\/|\s+o\s+|^(vincente|perdente|tbd|da definire)\b/i.test(name.trim())) return undefined;
  const key = `${sport}|${teamKey(name)}`;
  if (teamByKey.has(key)) return teamByKey.get(key);
  let id = sport === "calcio" ? slug(name) : `${slug(name)}-${sport}`;
  if (teamIds.has(id) && !newTeams.has(id)) id = `${id}-${sport}`;
  const italyNational = /^(italia|settebello|setterosa)\b/i.test(name);
  const n = norm(name);
  const category = /\b(primavera|u ?1[5-9]|u ?2[0-3]|under|giovani|juniores|youth)\b/.test(n)
    ? "giovanile"
    : /\b(women|femminile|donne|ladies|f)\b/.test(n)
      ? "femminile"
      : "maschile";
  const prev = newTeams.get(id);
  const italian = italyNational || DOMESTIC.test(comp) || prev?.italian || false;
  newTeams.set(id, {
    id, kind: "team", name, sport, sportId: sport, category, italian, italyNational,
    short: name.replace(/^(AC|AS|SS|US|FC|SSC)\s+/i, "").replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 3).toUpperCase() || "—",
    color: PALETTE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length],
  });
  teamByKey.set(key, id);
  teamIds.add(id);
  return id;
}

function athleteId(name, sport) {
  const n = norm(name);
  if (athleteByName.has(n)) return athleteByName.get(n);
  const id = slug(name);
  if (!newAthletes.has(id)) newAthletes.set(id, { id, kind: "athlete", name, sportId: sport, italian: true });
  athleteByName.set(n, id);
  return id;
}

/** DAZN non è mai «in chiaro», nemmeno quando un evento è gratis con registrazione (regola di Andrea). */
function tvChannel(t) {
  if (/^dazn\b/i.test(t.name)) return { name: "DAZN", free: false };
  return { name: t.name, free: !!t.free };
}

const files = readdirSync(RAW).filter((f) => f.endsWith(".json")).sort();
const events = new Map();
const sameEvent = new Map();
// Sinonimi usati dalle ricerche → id del catalogo
const SPORT_ALIAS = {
  "tiro-a-volo": "tiro", "tiro-a-segno": "tiro", "tiro-con-l-arco": "tiro-con-arco",
  "pentathlon-moderno": "pentathlon", "formula-1": "f1",
};
const fixSport = (s) => SPORT_ALIAS[s] ?? s;
const fixComp = (c) => {
  const m = /^(mondiali|europei)-(.+)$/.exec(c ?? "");
  return m && SPORT_ALIAS[m[2]] ? `${m[1]}-${SPORT_ALIAS[m[2]]}` : c;
};

let total = 0;
const peopleRaw = [];
for (const f of files) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(RAW, f), "utf8"));
  } catch (e) {
    warnings.push(`${f}: JSON non valido (${e.message})`);
    continue;
  }
  for (const c of data.newCompetitions ?? []) {
    if (c.sportId) c.sportId = fixSport(c.sportId);
    if (!compIds.has(c.id) && c.id && c.name) newComps.set(c.id, { id: c.id, name: c.name, sportId: c.sportId ?? null, tier: [1, 2, 3].includes(c.tier) ? c.tier : 1, ...(c.short ? { short: c.short } : {}) });
  }
  for (const r of data.people ?? []) peopleRaw.push({ ...r, _file: f });
  for (const r of data.events ?? []) {
    total++;
    if (r.sportId) r.sportId = fixSport(r.sportId);
    if (r.competitionId) r.competitionId = fixComp(r.competitionId);
    if (!r.date || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !r.sportId || !r.competitionId || !r.title) {
      warnings.push(`${f}: evento scartato (campi mancanti): ${r.title ?? "?"}`);
      continue;
    }
    if (!sportIds.has(r.sportId)) warnings.push(`${f}: sport sconosciuto "${r.sportId}" (${r.title})`);
    if (!compIds.has(r.competitionId) && !newComps.has(r.competitionId)) {
      newComps.set(r.competitionId, { id: r.competitionId, name: r.competitionId.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase()), sportId: r.sportId, tier: 1 });
      warnings.push(`${f}: competizione "${r.competitionId}" creata d'ufficio`);
    }
    const hasTime = typeof r.time === "string" && /^\d{1,2}:\d{2}$/.test(r.time);
    const homeId = teamId(r.home, r.sportId, r.competitionId);
    const awayId = teamId(r.away, r.sportId, r.competitionId);
    const athleteIds = (r.athletes ?? []).filter(Boolean).map((a) => athleteId(a, r.sportId));
    const key = homeId && awayId ? `${homeId}-${awayId}` : r.title;
    // lo stesso evento scritto due volte («Mondiali di pallanuoto 2027: inizio» e «Mondiali di pallanuoto: inizio») resta uno
    const dupKey = `${r.date}|${slug(`${r.competitionId}-${String(key).replace(/\b20\d\d\b/g, "")}`)}`;
    const id = sameEvent.get(dupKey) ?? `${r.date}--${slug(`${r.competitionId}-${key}`)}`.slice(0, 120);
    sameEvent.set(dupKey, id);
    const ev = {
      id,
      sportId: r.sportId,
      competitionId: r.competitionId,
      start: romeISO(r.date, hasTime ? r.time.padStart(5, "0") : "12:00"),
      title: r.title,
      ...(r.phase ? { phase: r.phase } : {}),
      ...(homeId ? { homeId } : {}),
      ...(awayId ? { awayId } : {}),
      ...(athleteIds.length ? { athleteIds } : {}),
      // nei motori contano anche le scuderie italiane (Ferrari, Ducati, Aprilia), sempre in pista
      italians: !!r.italians || ["f1", "motogp", "superbike"].includes(r.sportId),
      ...(r.italyNational || /^(italia|settebello|setterosa)\b/i.test(r.home ?? "") || /^(italia|settebello|setterosa)\b/i.test(r.away ?? "") ? { italyNational: true } : {}),
      ...([1, 2, 3].includes(r.tier) ? { tier: r.tier } : {}),
      ...(hasTime ? {} : { timeTbd: true }),
      ...(r.dateApprox ? { dateApprox: true } : {}),
      ...(r.venue ? { venue: r.venue } : {}),
      tv: (r.tv ?? []).filter((t) => t && t.name).map(tvChannel),
      ...(r.description ? { description: r.description } : {}),
      ...(r.sources?.length ? { sources: r.sources.filter((s) => s?.url).map((s) => ({ label: s.label || new URL(s.url).hostname, url: s.url })) } : {}),
      ...(r.result ? { result: String(r.result) } : {}),
      ...(r.recap ? { recap: String(r.recap).trim().slice(0, 900) } : {}),
      ...(r.laQual ? { laQual: String(r.laQual).trim().slice(0, 140) } : {}),
      ...(r.hot ? { hot: String(r.hot).trim().slice(0, 70) } : {}),
      // fine prevista da un programma ufficiale o da una fonte precisa, con la sua spiegazione
      ...(hasTime && /^\d{1,2}:\d{2}$/.test(r.endTime ?? "") ? { end: romeISO(r.endDate ?? r.date, r.endTime.padStart(5, "0")), ...(r.endNote ? { endNote: String(r.endNote).trim().slice(0, 140) } : {}) } : {}),
    };
    const prev = events.get(id);
    if (!prev || JSON.stringify(ev).length > JSON.stringify(prev).length) events.set(id, ev);
  }
}

/* ---------- Persone (database atleti esteso, caricato solo quando serve) ---------- */
const people = new Map();
const catalogAthleteByName = new Map([...newAthletes.values()].map((a) => [norm(a.name), a.id]));
for (const r of peopleRaw) {
  const name = String(r.name ?? "").trim();
  const sport = fixSport(r.sportId ?? "");
  if (!name || !sportIds.has(sport)) {
    warnings.push(`${r._file}: persona scartata (nome o sport non valido): ${name || "?"} / ${r.sportId}`);
    continue;
  }
  const n = norm(name);
  const id = athleteByName.get(n) ?? catalogAthleteByName.get(n) ?? (people.has(slug(name)) && people.get(slug(name)).sportId !== sport ? `${slug(name)}-${sport}` : slug(name));
  const teamIdsOf = [];
  const clubs = [];
  for (const tn of r.teams ?? []) {
    if (!tn) continue;
    const tid = teamByKey.get(`${sport}|${teamKey(tn)}`);
    if (tid) teamIdsOf.push(tid);
    else clubs.push(String(tn).trim());
  }
  const comps = (r.competitions ?? []).map(fixComp).filter((c) => compIds.has(c) || newComps.has(c));
  const prevP = people.get(id);
  const merged = {
    id,
    name: prevP?.name ?? name,
    sportId: sport,
    italian: r.italian !== false,
    // niente classifiche nel ruolo: invecchiano in una settimana
    ...(r.role || prevP?.role ? { role: String(prevP?.role ?? r.role).replace(/\s*·?\s*n\.\s*\d+[^·]*ranking[^·]*/i, "").trim().slice(0, 60) } : {}),
    ...(r.born || prevP?.born ? { born: Number(prevP?.born ?? r.born) || undefined } : {}),
  };
  const allTeams = [...new Set([...(prevP?.teamIds ?? []), ...teamIdsOf])];
  const allClubs = [...new Set([...(prevP?.clubs ?? []), ...clubs])].slice(0, 3);
  const allComps = [...new Set([...(prevP?.compIds ?? []), ...comps])];
  if (allTeams.length) merged.teamIds = allTeams;
  if (allClubs.length) merged.clubs = allClubs;
  if (allComps.length) merged.compIds = allComps;
  if (!merged.born) delete merged.born;
  people.set(id, merged);
}
// sesso di chi fa sport individuali: serve a non proporre a chi segue Sinner la finale femminile.
// 1) dal ruolo («· femminile», «WTA»…), 2) elenco fisso dei più seguiti, 3) dal nome di battesimo,
// solo se nel database quel nome è sempre dello stesso sesso
const GENDER_FIXED = {
  antonelli: "m", bagnaia: "m", bezzecchi: "m", ganna: "m", "milan-jonathan": "m", pogacar: "m", "elisa-longo-borghini": "f",
  vittozzi: "f", giacomel: "m", tamberi: "m", furlani: "m", battocletti: "f", "larissa-iapichino": "f", ceccon: "m",
  "sara-curtis": "f", "simona-quadarella": "f", pilato: "f", paltrinieri: "m", macchi: "m", errigo: "f", "paola-egonu": "f",
};
const roleGender = (r = "") => (/femminil|\bWTA\b|\bdonne\b/i.test(r) ? "f" : /maschil|\bATP\b|\buomini\b/i.test(r) ? "m" : null);
const firstName = (n) => norm(n).split(/\s+/)[0];
const byFirst = new Map();
for (const x of people.values()) {
  const g = GENDER_FIXED[x.id] ?? roleGender(x.role);
  if (!g) continue;
  const f = firstName(x.name);
  byFirst.set(f, (byFirst.get(f) ?? "") .includes(g) ? byFirst.get(f) : (byFirst.get(f) ?? "") + g);
}
let gendered = 0;
for (const x of people.values()) {
  const fromName = byFirst.get(firstName(x.name));
  const g = GENDER_FIXED[x.id] ?? roleGender(x.role) ?? (fromName === "f" || fromName === "m" ? fromName : null);
  if (g) { x.gender = g; gendered++; } else delete x.gender;
}
const peopleList = [...people.values()].sort((a, b) => a.name.localeCompare(b.name, "it"));
writeFileSync(join(ROOT, "data/people.json"), JSON.stringify(peopleList) + "\n");
console.log(`Persone con sesso noto: ${gendered}`);
console.log(`Persone: ${peopleList.length} (con squadre: ${peopleList.filter((x) => x.teamIds).length}, con competizioni: ${peopleList.filter((x) => x.compIds).length})`);

// Canali TV trovati a parte (data/tv-fill.json): solo per gli eventi che non ne hanno, sempre con la fonte.
const fillPath = join(ROOT, "data/tv-fill.json");
if (existsSync(fillPath)) {
  const fill = JSON.parse(readFileSync(fillPath, "utf8"));
  let filled = 0;
  for (const ev of events.values()) {
    if (ev.tv.length) continue;
    const day = ev.start.slice(0, 10);
    const c = fill.byCompetition?.[ev.competitionId];
    const hit = fill.byEvent?.[ev.id] ?? (c && (!c.from || day >= c.from) && (!c.to || day <= c.to) ? c : null);
    if (!hit?.tv?.length) continue;
    ev.tv = hit.tv.filter((t) => t?.name).map(tvChannel);
    if (hit.source?.url) ev.sources = [...(ev.sources ?? []), { label: hit.source.label || new URL(hit.source.url).hostname, url: hit.source.url }];
    filled++;
  }
  console.log(`Canali TV aggiunti da tv-fill.json: ${filled}`);
}

// Video ufficiali «Rivedi» (data/videos.json): solo quelli già controllati da scripts/check-videos.mjs,
// che ci scrive il canale vero preso da YouTube.
const videosPath = join(ROOT, "data/videos.json");
if (existsSync(videosPath)) {
  const vids = JSON.parse(readFileSync(videosPath, "utf8"));
  let withVideo = 0;
  for (const [id, vl] of Object.entries(vids.events ?? {})) {
    const ev = events.get(id);
    const ok = (vl ?? []).filter((v) => /^[\w-]{11}$/.test(v?.id ?? "") && v.channel).slice(0, 2);
    if (!ev || !ok.length) continue;
    ev.videos = ok.map((v) => ({ id: v.id, label: String(v.label || v.title).trim().slice(0, 80), channel: v.channel }));
    withVideo++;
  }
  // senza un video suo, l'evento prende quello della competizione e, in mancanza, quello dello sport
  // (data/videos-general.json: { competitions: {id: [...]}, sports: {id: [...]} })
  const genPath = process.env.VIDEOS_GENERAL || join(ROOT, "data/videos-general.json");
  const gen = existsSync(genPath) ? JSON.parse(readFileSync(genPath, "utf8")) : {};
  vids.competitions = { ...(vids.competitions ?? {}), ...(gen.competitions ?? {}) };
  vids.sports = { ...(vids.sports ?? {}), ...(gen.sports ?? {}) };
  const pick = (vl) => (vl ?? []).filter((v) => /^[\w-]{11}$/.test(v?.id ?? "") && v.channel).slice(0, 1)
    .map((v) => ({ id: v.id, label: String(v.label || v.title).trim().slice(0, 80), channel: v.channel }));
  let byComp = 0, bySport = 0;
  for (const ev of events.values()) {
    if (ev.videos?.length) continue;
    const c = pick(vids.competitions?.[ev.competitionId]);
    if (c.length) { ev.videos = c; byComp++; continue; }
    const sp = pick(vids.sports?.[ev.sportId]);
    if (sp.length) { ev.videos = sp; bySport++; }
  }
  console.log(`Eventi con video: ${withVideo} propri, ${byComp} della competizione, ${bySport} dello sport (su ${events.size})`);
}

const list = [...events.values()].sort((a, b) => a.start.localeCompare(b.start));
const dates = list.map((e) => e.start.slice(0, 10)).sort();
const prev = JSON.parse(readFileSync(join(ROOT, "data/events.json"), "utf8"));
// fonti in tabella unica: molti eventi citano le stesse pagine (pesa meno sul telefono)
const sources = [];
const srcIndex = new Map();
for (const e of list) {
  if (!e.sources) continue;
  e.src = e.sources.map((s) => {
    const k = `${s.label}\u0000${s.url}`;
    if (!srcIndex.has(k)) srcIndex.set(k, sources.push(s) - 1);
    return srcIndex.get(k);
  });
  delete e.sources;
}
// catalogo piccolo (competizioni, squadre, atleti nuovi): lo usano tutte le pagine,
// mentre gli eventi si caricano solo dove servono
const catalog = {
  competitions: [...newComps.values()],
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  teams: [...newTeams.values()].map(({ sport, ...t }) => t),
  athletes: [...newAthletes.values()],
};
writeFileSync(join(ROOT, "data/catalog.json"), JSON.stringify(catalog, null, 1) + "\n");
const out = {
  generatedAt: new Date().toISOString(),
  from: dates[0] ?? null,
  to: dates[dates.length - 1] ?? null,
  days: prev.days ?? {},
  sources,
  events: list,
};
writeFileSync(join(ROOT, "data/events.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`File: ${files.length} · eventi letti: ${total} · eventi unici: ${list.length}`);
console.log(`Periodo: ${out.from} → ${out.to}`);
console.log(`Nuove: ${catalog.competitions.length} competizioni, ${catalog.teams.length} squadre, ${catalog.athletes.length} atleti`);
const unknownSports = [...new Set(list.map((e) => e.sportId).filter((s) => !sportIds.has(s)))];
if (unknownSports.length) console.log(`Sport da aggiungere al catalogo: ${unknownSports.join(", ")}`);
if (warnings.length) console.log(`Avvisi (${warnings.length}):\n- ` + warnings.slice(0, 40).join("\n- "));
