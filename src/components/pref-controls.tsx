"use client";

import { useEffect, useMemo, useState } from "react";
import type { Competition, Sport } from "@/lib/types";
import { OTHER_SPORTS, TOP_SPORTS, sportOf } from "@/data/sports";
import { competitionsOfSport, COMPETITIONS } from "@/data/competitions";
import { ATHLETES, TEAM_BY_ID, TEAMS } from "@/data/entities";
import { allPeople, loadPeople, peopleReady } from "@/lib/people";
import { defaultSportPref, isOptInCompetition, sportPref, type Level, type Prefs, type SportPref } from "@/lib/prefs";
import { toggleIn, usePrefs } from "@/lib/store";
import { tierIcon, tierLabel } from "./ui";
import { hasMark, TeamDot } from "./event-views";

/* ---------- Interruttore ---------- */
export function Toggle({ checked, onChange, label, hint, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; id: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="font-semibold block">{label}</span>
        {hint && <span className="text-sm text-muted block mt-0.5">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-12 h-7 rounded-full transition-colors ${checked ? "bg-gold" : "bg-fg/15"}`}
      >
        <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}

/* ---------- Livello per sport ---------- */
const LEVELS: [Level, string][] = [
  ["always", "Sempre"],
  ["big", "Grandi eventi"],
  ["never", "Mai"],
];

export function LevelPicker({ value, onChange, name }: { value: Level; onChange: (l: Level) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={`Quanto seguire ${name}`} className="inline-flex rounded-full border border-line bg-fg/[0.04] p-0.5 shrink-0">
      {LEVELS.map(([k, l]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[12px] font-display font-semibold transition-colors whitespace-nowrap ${
            value === k
              ? k === "always"
                ? "bg-claret-hi text-white"
                : k === "big"
                  ? "bg-gold text-deep"
                  : "bg-fg/20 text-fg"
              : "text-muted hover:text-fg"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Cosa vuol dire «Grandi eventi» per questo sport, con i nomi veri. */
function bigSummary(comps: Competition[], minTier: 2 | 3): string {
  const pick = comps
    .filter((c) => c.tier >= minTier)
    .sort((a, b) => a.tier - b.tier) // prima i grandi eventi propri dello sport, poi Mondiali ed Europei
    .map((c) => (c.name.length > 24 && c.short ? c.short : c.name));
  const names = [...new Set(pick)];
  if (!names.length) return minTier === 3 ? "Solo Mondiali, Europei, Olimpiadi" : "Grandi eventi e Olimpiadi";
  return `Grandi eventi: ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}`;
}

/** Senza eccezioni, la competizione si vede con il livello scelto per lo sport? */
function autoVisible(sp: SportPref, c: { id: string; tier: number; sportId?: string | null }): boolean {
  if (isOptInCompetition(c.id, c.sportId ?? undefined)) return false;
  return sp.level === "always" || (sp.level === "big" && c.tier >= sp.minTier);
}

function setSport(p: Prefs, id: string, patch: Partial<SportPref>): Prefs {
  return { ...p, sports: { ...p.sports, [id]: { ...sportPref(p, id), ...patch } } };
}

export function SportRow({ sport, defaultOpen = false }: { sport: Sport; defaultOpen?: boolean }) {
  const [prefs, update] = usePrefs();
  const [open, setOpen] = useState(defaultOpen);
  const sp = sportPref(prefs, sport.id);
  const comps = competitionsOfSport(sport.id);
  const overrides = comps.filter((c) => prefs.competitions[c.id]).length;

  return (
    <div id={`sport-${sport.id}`} className="border-t border-line first:border-t-0 scroll-mt-[calc(6rem+env(safe-area-inset-top))]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
        <span className="text-xl w-7 text-center" aria-hidden>{sport.emoji}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex-1 min-w-[120px] text-left">
          <span className="font-semibold">{sport.name}</span>
          <span className="block text-xs text-muted">
            {sp.level === "never"
              ? "Non lo segui"
              : sp.level === "always"
                ? "Tutti gli eventi"
                : bigSummary(comps, sp.minTier)}
            {sp.italiansOnly && sp.level !== "never" ? " · solo con italiani" : ""}
            {overrides ? ` · ${overrides} eccezioni` : ""}
            <span> · {open ? "chiudi" : "dettagli"}</span>
          </span>
        </button>
        <LevelPicker value={sp.level} name={sport.name} onChange={(level) => update((p) => setSport(p, sport.id, level === "big" ? { level, minTier: 2 } : { level }))} />
      </div>
      {open && (
        <div className="pb-4 sm:pl-10 space-y-3">
          {sp.level === "big" && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Quali grandi eventi">
              {([[2, "⭐ Grandi eventi dello sport + 🏆 Mondiali, Europei, Olimpiadi"], [3, "Solo 🏆 Mondiali, Europei, Olimpiadi"]] as [2 | 3, string][]).map(([t, l]) => (
                <button key={t} type="button" role="radio" aria-checked={sp.minTier === t}
                  onClick={() => update((p) => setSport(p, sport.id, { minTier: t }))}
                  className={`text-xs rounded-xl px-3 py-2 border text-left ${sp.minTier === t ? "border-gold bg-gold/15 text-gold-tx" : "border-line text-muted hover:text-fg"}`}>
                  {l}
                </button>
              ))}
            </div>
          )}
          {sp.level !== "never" && (
            <Toggle id={`it-${sport.id}`} checked={sp.italiansOnly}
              onChange={(v) => update((p) => setSport(p, sport.id, { italiansOnly: v }))}
              label="Solo con italiani in gara" hint="Nasconde gare e partite senza atleti o squadre italiane." />
          )}
          {comps.length > 0 && (
            <div>
              <p className="tag text-muted mb-2">Competizione per competizione · tocca per cambiare</p>
              <ul className="rounded-xl border border-line divide-y divide-line">
                {comps.map((c) => {
                  const o = prefs.competitions[c.id];
                  const fav = prefs.favCompetitions.includes(c.id);
                  return (
                    <li key={c.id} className="relative flex items-center gap-2 px-3 py-2.5 focus-within:bg-fg/[0.05] hover:bg-fg/[0.03]">
                      <span className="flex-1 min-w-0 text-sm">
                        {c.name}
                        <span className="block text-[11px] text-muted">
                          {tierLabel(c.tier, c.name) ? `${tierIcon(c.tier)} ${tierLabel(c.tier, c.name)}` : "Stagione regolare"}
                          {isOptInCompetition(c.id, sport.id) ? " · solo se la scegli" : ""}
                        </span>
                      </span>
                      <span aria-hidden className={`shrink-0 inline-flex items-center gap-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        fav ? "bg-claret-hi/20 text-rose-soft px-2.5 py-1"
                          : o === "include" ? "bg-gold/15 text-gold-tx px-2.5 py-1"
                            : o === "exclude" ? "bg-fg/10 text-fg px-2.5 py-1"
                              : "text-muted"
                      }`}>
                        {fav ? "♥ Preferita" : o === "include" ? "Sempre" : o === "exclude" ? "🙈 Nascosta" : autoVisible(sp, c) ? "Si vede" : "Non si vede"}
                        <span className="text-[10px] opacity-70">▾</span>
                      </span>
                      {/* menu nativo invisibile sopra tutta la riga: si tocca ovunque */}
                      <select
                        aria-label={`${c.name}: cosa mostrare`}
                        value={fav ? "fav" : (o ?? "")}
                        onChange={(ev) => {
                          const v = ev.target.value;
                          update((p) => {
                            const competitions = { ...p.competitions };
                            delete competitions[c.id];
                            let favCompetitions = p.favCompetitions.filter((x) => x !== c.id);
                            if (v === "include" || v === "exclude") competitions[c.id] = v;
                            if (v === "fav") favCompetitions = [...favCompetitions, c.id];
                            return { ...p, competitions, favCompetitions };
                          });
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      >
                        <option value="">Come lo sport ({autoVisible(sp, c) ? "ora si vede" : "ora non si vede"})</option>
                        <option value="include">Mostra sempre</option>
                        <option value="exclude">Nascondi</option>
                        <option value="fav">♥ Preferita (mostra sempre e metti in evidenza)</option>
                      </select>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-muted mt-2">
                Di base ogni competizione segue il livello dello sport. Con «Mostra sempre» la vedi anche se lo sport è su
                «Grandi eventi» o «Mai»; con «Nascondi» sparisce anche se lo sport è su «Sempre».
              </p>
            </div>
          )}
          {(prefs.sports[sport.id] || overrides > 0) && (
            <button type="button" className="text-xs text-muted underline hover:text-fg"
              onClick={() => update((p) => {
                const sports = { ...p.sports };
                delete sports[sport.id];
                const competitions = Object.fromEntries(Object.entries(p.competitions).filter(([k]) => !comps.some((c) => c.id === k)));
                return { ...p, sports, competitions };
              })}>
              Ripristina impostazioni predefinite ({defaultSportPref(sport.id).level === "big" && defaultSportPref(sport.id).minTier === 2 ? "grandi eventi" : "solo Mondiali, Europei, Olimpiadi"})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function SportList({ query = "", openId }: { query?: string; openId?: string }) {
  const [prefs, update] = usePrefs();
  const q = query.trim().toLowerCase();
  const groups = [
    { id: "top", label: "I più seguiti", sports: TOP_SPORTS },
    { id: "az", label: "Tutti gli altri, dalla A alla Z", sports: OTHER_SPORTS },
  ];
  const initial = OTHER_SPORTS.some((s) => s.id === openId) ? "az" : "top";
  const [openGroups, setOpenGroups] = useState<string[]>([initial]);
  return (
    <div className="space-y-4">
      {groups.map((g) => {
        const list = g.sports.filter((s) => !q || s.name.toLowerCase().includes(q));
        if (!list.length) return null;
        const open = !!q || openGroups.includes(g.id);
        const counts = { always: 0, big: 0, never: 0 };
        for (const s of list) counts[sportPref(prefs, s.id).level]++;
        const summary = [
          counts.always && `${counts.always} su «Sempre»`,
          counts.big && `${counts.big} su «Grandi eventi»`,
          counts.never && `${counts.never} su «Mai»`,
        ].filter(Boolean).join(" · ");
        return (
          <section key={g.id} aria-labelledby={`g-${g.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-1.5">
              <button
                type="button"
                id={`g-${g.id}`}
                aria-expanded={open}
                aria-controls={`gl-${g.id}`}
                disabled={!!q}
                onClick={() => setOpenGroups((o) => (o.includes(g.id) ? o.filter((x) => x !== g.id) : [...o, g.id]))}
                className="group flex items-center gap-2 text-left min-h-9"
              >
                <span className="tag text-gold-tx">{g.label}</span>
                <span className="text-[11px] text-muted">{list.length} sport</span>
                {!q && (
                  <span aria-hidden className={`text-gold-tx text-xs transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
                )}
              </button>
              {open && (
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-muted mr-1">Tutti:</span>
                  {LEVELS.map(([k, l]) => (
                    <button key={k} type="button" className="rounded-full border border-line px-2 py-1 text-muted hover:text-fg"
                      aria-label={`${l}: tutti gli sport di ${g.label}`}
                      onClick={() => update((p) => {
                        const sports = { ...p.sports };
                        for (const s of list) sports[s.id] = { ...sportPref(p, s.id), level: k };
                        return { ...p, sports };
                      })}>
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {open ? (
              <div id={`gl-${g.id}`} className="rounded-2xl border border-line bg-navy-900 px-3 sm:px-4">
                {list.map((s) => (
                  <SportRow key={s.id} sport={s} defaultOpen={openId === s.id} />
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpenGroups((o) => [...o, g.id])}
                className="w-full rounded-2xl border border-line bg-navy-900 px-4 py-3 text-left hover:border-gold/50 transition-colors"
              >
                <span className="flex items-center gap-1 text-lg leading-none" aria-hidden>
                  {list.slice(0, 9).map((s) => <span key={s.id}>{s.emoji}</span>)}
                  {list.length > 9 && <span className="text-xs text-muted ml-1">+{list.length - 9}</span>}
                </span>
                <span className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                  <span className="text-muted">{summary}</span>
                  <span className="font-display font-semibold text-gold-tx">Mostra e modifica →</span>
                </span>
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- Preferiti: squadre, atleti, competizioni ---------- */
type FavKind = "team" | "athlete" | "competition";
interface FavItem { id: string; kind: FavKind; name: string; sub: string; emoji: string; italian?: boolean; known?: number }

const CAT_LABEL = { maschile: "", femminile: " · femminile", giovanile: " · giovanile" } as const;

const TOP_IDS = new Set(TOP_SPORTS.map((s) => s.id));

/** Le persone del database esteso, con ruolo e squadra per riconoscerle. */
function personItems(): FavItem[] {
  return allPeople().map((x) => {
    const teams = (x.teamIds ?? []).map((id) => TEAM_BY_ID[id]?.name).filter(Boolean) as string[];
    const where = [...teams, ...(x.clubs ?? [])].slice(0, 2).join(", ");
    return {
      id: x.id, kind: "athlete" as const, name: x.name, emoji: sportOf(x.sportId).emoji, italian: x.italian,
      // quanto è probabile che sia «quello» che cerchi: prima squadra seguita e sport tra i più seguiti
      known: ((x.teamIds ?? []).some((id) => TEAM_BY_ID[id]?.category === "maschile") ? 0.04 : 0) + (TOP_IDS.has(x.sportId) ? 0.02 : 0),
      sub: [sportOf(x.sportId).name, x.role, where, x.italian ? "🇮🇹" : ""].filter(Boolean).join(" · "),
    };
  });
}

/** Bandiera o colori sociali per le squadre, emoji dello sport per il resto. */
function ItemIcon({ it, big = false }: { it: FavItem; big?: boolean }) {
  if (it.kind === "team" && hasMark(it.id)) return <span aria-hidden className="inline-flex items-center"><TeamDot id={it.id} className={big ? "size-5" : "size-4"} /></span>;
  return <span aria-hidden className={big ? "text-lg" : ""}>{it.emoji}</span>;
}

/** Prima chi inizia con quello che hai scritto, poi chi lo contiene. */
function rank(it: FavItem, nq: string): number {
  const n = norm(it.name);
  if (n.startsWith(nq)) return 0;
  const words = n.split(/[\s-]+/);
  if (words.some((w) => w === nq)) return 0.25; // cognome esatto: «Croci» prima di «Crociani»
  if (words.some((w) => w.startsWith(nq))) return 1;
  if (n.includes(nq)) return 2;
  return 3;
}

export function allFavItems(): FavItem[] {
  return [
    ...TEAMS.map((t) => ({ id: t.id, kind: "team" as const, name: t.name, sub: `${sportOf(t.sportId).name}${CAT_LABEL[t.category]}${t.italyNational ? " · Nazionale" : ""}`, emoji: sportOf(t.sportId).emoji })),
    ...ATHLETES.map((a) => ({ id: a.id, kind: "athlete" as const, name: a.name, sub: `${sportOf(a.sportId).name}${a.italian ? " · 🇮🇹" : ""}`, emoji: sportOf(a.sportId).emoji, italian: a.italian })),
    ...COMPETITIONS.filter((c) => !c.id.startsWith("mondiali-") && !c.id.startsWith("europei-")).map((c) => ({
      id: c.id, kind: "competition" as const, name: c.name, sub: `${c.sportId ? sportOf(c.sportId).name : "Multi-sport"}${tierLabel(c.tier, c.name) ? ` · ${tierIcon(c.tier)} ${tierLabel(c.tier, c.name)}` : ""}`, emoji: c.sportId ? sportOf(c.sportId).emoji : "🏅",
    })),
  ];
}

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function isFav(p: Prefs, it: { id: string; kind: FavKind }) {
  return it.kind === "team" ? p.teams.includes(it.id) : it.kind === "athlete" ? p.athletes.includes(it.id) : p.favCompetitions.includes(it.id);
}
export function toggleFav(p: Prefs, it: { id: string; kind: FavKind }): Prefs {
  if (it.kind === "team") return { ...p, teams: toggleIn(p.teams, it.id) };
  if (it.kind === "athlete") return { ...p, athletes: toggleIn(p.athletes, it.id) };
  return { ...p, favCompetitions: toggleIn(p.favCompetitions, it.id) };
}

const SUGGESTED = ["fiorentina", "fiorentina-primavera", "fiorentina-femminile", "inter", "milan", "juventus", "napoli", "roma", "sinner", "paolini", "brignone", "goggia", "bagnaia", "antonelli", "champions-league", "sei-nazioni"];

export function FavoritesPicker() {
  const [prefs, update] = usePrefs();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<FavKind | "all">("all");
  const [peopleOn, setPeopleOn] = useState(peopleReady());
  useEffect(() => {
    if (!peopleReady()) loadPeople().then(() => setPeopleOn(true));
  }, []);
  const items = useMemo(() => {
    const base = allFavItems();
    if (!peopleOn) return base;
    const people = personItems();
    const known = new Set(people.map((x) => x.id));
    // le schede del database esteso sostituiscono quelle brevi (hanno ruolo e squadra)
    return [...base.filter((it) => !(it.kind === "athlete" && known.has(it.id))), ...people];
  }, [peopleOn]);
  const staticAthletes = useMemo(() => new Set(ATHLETES.map((a) => a.id)), []);
  const nq = norm(q.trim());
  const results = nq
    ? items
        .filter((it) => (kind === "all" || it.kind === kind) && (norm(it.name).includes(nq) || (nq.length >= 3 && norm(it.sub).includes(nq))))
        // a parità di corrispondenza: prima i nomi più noti (schede di base), poi gli italiani
        .map((it) => [it, rank(it, nq) + (it.kind === "athlete" ? 0.5 : 0) - (staticAthletes.has(it.id) ? 0.12 : 0) - (it.italian ? 0.06 : 0) - (it.known ?? 0)] as const)
        .sort((a, b) => a[1] - b[1] || a[0].name.localeCompare(b[0].name, "it"))
        .map(([it]) => it)
        .slice(0, 40)
    : kind === "athlete"
      ? items.filter((it) => it.kind === "athlete" && staticAthletes.has(it.id)).slice(0, 60)
      : items.filter((it) => (kind === "all" ? SUGGESTED.includes(it.id) : it.kind === kind)).slice(0, kind === "all" ? 16 : 60);
  const chosen = items.filter((it) => isFav(prefs, it));

  return (
    <div>
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4" aria-label="I tuoi preferiti">
          {chosen.map((it) => (
            <button key={`${it.kind}-${it.id}`} type="button" onClick={() => update((p) => toggleFav(p, it))}
              className="inline-flex items-center gap-1.5 rounded-full bg-claret-hi/20 text-rose-soft border border-claret-hi/40 pl-3 pr-2 py-1.5 text-sm font-semibold hover:bg-claret-hi/30"
              aria-label={`Rimuovi ${it.name} dai preferiti`}>
              <ItemIcon it={it} /> {it.name} <span aria-hidden className="text-fg/60 ml-0.5">✕</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="fav-search" className="sr-only">Cerca squadre, atleti, competizioni</label>
        <input id="fav-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca: Fiorentina, Sinner, Champions…" autoComplete="off"
          className="flex-1 rounded-xl border border-line bg-navy-900 px-4 py-3 text-[15px] placeholder:text-muted focus:border-gold outline-none" />
        <div className="flex rounded-xl border border-line bg-fg/[0.04] p-1 overflow-x-auto scrollbar-none" role="group" aria-label="Tipo">
          {([["all", "Tutto"], ["team", "Squadre"], ["athlete", "Atleti"], ["competition", "Competizioni"]] as [FavKind | "all", string][]).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-semibold ${kind === k ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {!nq && kind === "all" && (
        <>
          <p className="tag text-muted mt-4 mb-2">Suggeriti · tocca per seguire</p>
          <ul className="flex flex-wrap gap-2">
            {results.map((it) => {
              const on = isFav(prefs, it);
              return (
                <li key={`${it.kind}-${it.id}`}>
                  <button type="button" aria-pressed={on} onClick={() => update((p) => toggleFav(p, it))}
                    className={`inline-flex items-center gap-1.5 rounded-full border pl-2.5 pr-3 py-2 text-[13px] font-semibold transition-colors ${on ? "border-claret-hi/50 bg-claret-hi/15 text-rose-soft" : "border-line bg-navy-900 hover:border-line-strong"}`}>
                    <ItemIcon it={it} />
                    {it.name}
                    <span aria-hidden className={on ? "text-rose-soft" : "text-muted"}>{on ? "♥" : "+"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {(nq || kind !== "all") && (
      <ul className="grid sm:grid-cols-2 gap-2 mt-3">
        {results.map((it) => {
          const on = isFav(prefs, it);
          return (
            <li key={`${it.kind}-${it.id}`}>
              <button type="button" aria-pressed={on} onClick={() => update((p) => toggleFav(p, it))}
                className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${on ? "border-claret-hi/50 bg-claret-hi/15" : "border-line bg-navy-900 hover:border-line-strong"}`}>
                <ItemIcon it={it} big />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{it.name}</span>
                  <span className="block text-xs text-muted truncate">{it.sub}</span>
                </span>
                <span className={`text-sm font-bold ${on ? "text-rose-soft" : "text-muted"}`}>{on ? "♥" : "+"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      )}
      {nq && !results.length && <p className="text-sm text-muted mt-3">{peopleOn ? <>Nessun risultato per «{q}». Prova con il solo cognome o con il nome della squadra.</> : "Sto caricando l'elenco completo degli atleti…"}</p>}
    </div>
  );
}
