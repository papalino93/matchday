"use client";

import { hotReason } from "@/lib/hot";
import Link from "next/link";
import { Fragment, useState } from "react";
import type { SportEvent } from "@/lib/types";
import { competitionOf, competitionShort } from "@/data/competitions";
import { sportOf } from "@/data/sports";
import { TEAM_BY_ID } from "@/data/entities";
import { eventTier, isItalyNational, matchReason, type Prefs } from "@/lib/prefs";
import { athletesOf, expectedEnd, statusOf, timeLabel } from "@/lib/events";
import { dayKey, hhmm, shortDay } from "@/lib/time";
import { flagOf } from "@/lib/flags";
import { useViewMode } from "@/lib/view-mode";
import { kitBackground, kitOf } from "@/data/kits";
import { VideoButton } from "./videos";
import { BellButton, Chip, Flag, isLongResult, LiveBadge, Result, SportIcon, TierBadge, tierIcon, tierLabel, TvChips, TvIcon, TvLabel } from "./ui";

const href = (e: SportEvent) => `/evento/${encodeURIComponent(e.id)}`;

function Reasons({ e, prefs }: { e: SportEvent; prefs: Prefs }) {
  const r = matchReason(prefs, e);
  const favTeam = [e.homeId, e.awayId].find((id) => id && prefs.teams.includes(id));
  const favAth = e.athleteIds?.find((id) => prefs.athletes.includes(id));
  const hot = hotReason(e);
  return (
    <>
      {hot && r !== null && prefs.hotMoments !== false && <Chip tone="fav">🔥 {hot}</Chip>}
      {r === "team" && favTeam && <Chip tone="fav">♥ {TEAM_BY_ID[favTeam]?.name}</Chip>}
      {r === "athlete" && favAth && <Chip tone="fav">♥ {athletesOf(e).find((a) => a.id === favAth)?.name}</Chip>}
      {r === "competition" && <Chip tone="fav">♥ {competitionShort(e.competitionId)}</Chip>}
      {isItalyNational(e) && <Chip tone="it">🇮🇹 Nazionale</Chip>}
      {eventTier(e) >= 2 && <Chip tone="gold">{tierIcon(eventTier(e))} {tierLabel(eventTier(e), competitionOf(e.competitionId).name)}</Chip>}
      {e.italians && !isItalyNational(e) && e.athleteIds?.length ? <Chip tone="it">🇮🇹 Italiani in gara</Chip> : null}
      {e.laQual && <Chip tone="gold">🎟️ Qualifica LA 2028</Chip>}
    </>
  );
}

export function Crest({ id }: { id?: string }) {
  const flag = flagOf(id);
  if (flag) return <Flag code={flag} className="size-14 sm:size-16 !ring-2 ring-fg/15" />;
  const t = id ? TEAM_BY_ID[id] : undefined;
  const short = t?.short ?? "—";
  const kit = kitOf(id);
  if (kit) {
    return (
      <span className="relative size-14 sm:size-16 rounded-full grid place-items-center overflow-hidden ring-2 ring-white/25 shadow-md" style={{ background: kitBackground(kit) }} aria-hidden>
        <span className="rounded-md bg-black/55 px-1.5 py-0.5 font-display font-black text-xs sm:text-sm text-white tracking-wide">{short}</span>
      </span>
    );
  }
  const light = t ? isLight(t.color) : false;
  return (
    <span
      className="size-14 sm:size-16 rounded-full grid place-items-center font-display font-black text-sm sm:text-base ring-2 ring-fg/15"
      style={{ background: t?.color ?? "#2B3E5E", color: light ? "#0D1628" : "#fff" }}
      aria-hidden
    >
      {short}
    </span>
  );
}

export function hasMark(id: string) {
  return !!(flagOf(id) || kitOf(id));
}

/** Bandiera o colori sociali in piccolo, davanti al titolo della partita. */
export function TeamDot({ id, className = "size-4" }: { id: string; className?: string }) {
  const flag = flagOf(id);
  if (flag) return <Flag code={flag} className={className} />;
  const kit = kitOf(id)!;
  return <span className={`inline-block shrink-0 rounded-full ring-1 ring-fg/20 ${className}`} style={{ background: kitBackground(kit) }} />;
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/** Card grande in evidenza (match del giorno). */
export function FeatureCard({ e, prefs, now }: { e: SportEvent; prefs: Prefs; now: number }) {
  const st = statusOf(e, now);
  const comp = competitionOf(e.competitionId);
  const isMatch = !!(e.homeId && e.awayId);
  return (
    <Link
      href={href(e)}
      className="group relative flex flex-col justify-between gap-5 rounded-[28px] p-6 sm:p-7 min-h-[260px] overflow-hidden bg-claret text-white on-color transition-transform hover:-translate-y-0.5"
      style={{ backgroundImage: "radial-gradient(500px 300px at 110% -20%, rgba(194,24,91,.55), transparent 60%), linear-gradient(160deg, rgba(255,255,255,.06), transparent)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="tag flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          {st === "live" ? <LiveBadge /> : st === "finished" ? "Concluso" : "In evidenza"} · {competitionShort(e.competitionId)}{e.phase && e.phase.length <= 24 && !e.title.toLowerCase().includes(e.phase.toLowerCase()) ? ` · ${e.phase}` : ""}
        </span>
        {matchReason(prefs, e) === "team" || matchReason(prefs, e) === "athlete" ? <span className="tag text-gold-tx shrink-0">♥ Preferito</span> : <TierBadge tier={eventTier(e)} name={comp.name} className="text-xs shrink-0" />}
      </div>
      {st !== "finished" && prefs.hotMoments !== false && hotReason(e) && (
        <span className="-mt-2 self-start rounded-full bg-white/15 px-3 py-1 text-[13px] font-display font-bold">🔥 {hotReason(e)}</span>
      )}

      {isMatch ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 flex flex-col items-center gap-2 text-center min-w-0">
            <Crest id={e.homeId} />
            <b className="font-display text-sm sm:text-[15px] leading-tight">{TEAM_BY_ID[e.homeId!]?.name}</b>
          </div>
          <div className="text-center">
            {st === "finished" && e.result && !isLongResult(e) ? (
              <Result e={e} now={now} className="!text-2xl sm:!text-3xl !bg-black/20" />
            ) : (
              <span className="font-display font-black text-4xl sm:text-5xl tabular-nums">{e.timeTbd ? <TbdTime /> : timeLabel(e, true)}</span>
            )}
          </div>
          <div className="flex-1 flex flex-col items-center gap-2 text-center min-w-0">
            <Crest id={e.awayId} />
            <b className="font-display text-sm sm:text-[15px] leading-tight">{TEAM_BY_ID[e.awayId!]?.name}</b>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl" aria-hidden>{sportOf(e.sportId).emoji}</span>
            <span className="font-display font-black text-4xl tabular-nums">{e.timeTbd ? <TbdTime /> : timeLabel(e, true)}</span>
          </div>
          {/* h2: sta subito sotto il titolo della giornata (h1), prima di ogni altra sezione */}
          <h2 className="text-2xl sm:text-[28px] font-black leading-tight">{rowTitle(e.title, comp.name, undefined, [sportOf(e.sportId).name, comp.short ?? ""])}</h2>
          {athletesOf(e).length > 0 && (
            <p className="text-sm text-white/80 mt-1">{athletesOf(e).map((a) => a.name).join(", ")}</p>
          )}
        </div>
      )}

      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 text-[13px] text-white/90">
        {e.tv.length ? <TvLabel e={e} className="max-w-full sm:max-w-[60%]" /> : <span className="shrink-0 truncate">{sportOf(e.sportId).name}</span>}
        <span className="min-w-0 max-w-full truncate sm:text-right">{e.venue ?? e.phase ?? ""}</span>
      </div>
    </Link>
  );
}

/** Card editoriale. */
export function EventCard({ e, prefs, now }: { e: SportEvent; prefs: Prefs; now: number }) {
  const st = statusOf(e, now);
  const marks = e.homeId && e.awayId && hasMark(e.homeId) && hasMark(e.awayId) ? [e.homeId, e.awayId] : null;
  const comp = competitionOf(e.competitionId);
  const big = eventTier(e) >= 2;
  return (
    <article
      className={`relative group rounded-[var(--radius-card)] border p-5 flex flex-col gap-3 transition-all hover:-translate-y-0.5 ${
        big
          ? "border-gold/40 bg-[linear-gradient(180deg,rgba(173,150,101,.10),transparent_60%)] bg-navy-900"
          : "border-line bg-navy-900 hover:border-line-strong"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-muted">
          <SportIcon sportId={e.sportId} />
          <span className="truncate">{groupTitle(sportOf(e.sportId).name, comp.short ?? comp.name)}</span>
        </div>
        <span className={`font-display font-extrabold text-xl tabular-nums ${st === "live" ? "text-rose-soft" : ""}`}>
          {e.timeTbd ? <TbdTime /> : timeLabel(e, true)}
        </span>
      </div>
      <h3 className="text-lg font-extrabold leading-snug">
        <Link href={href(e)} className="after:absolute after:inset-0 after:rounded-[var(--radius-card)]">
          {marks && (
            <span className="inline-flex -space-x-1 align-[-3px] mr-2" aria-hidden>
              <TeamDot id={marks[0]} className="size-5" />
              <TeamDot id={marks[1]} className="size-5" />
            </span>
          )}
          {/* la competizione è già scritta sopra: "Staffetta mista", non "Europei di cross – staffetta mista" */}
          {(e.homeId && e.awayId ? e.title : rowTitle(e.title, comp.name, undefined, [sportOf(e.sportId).name, comp.short ?? ""])).replace(" – ", "\u00a0– ").replace(/ (U\d\d|Primavera|Women)\b/g, "\u00a0$1")}
        </Link>
      </h3>
      {e.description && !(st === "finished" && prefs.noSpoiler && !prefs.revealed.includes(e.id)) && <p className="text-sm text-ink-soft leading-relaxed line-clamp-3">{e.description}</p>}
      <div className="flex flex-wrap gap-1.5">
        <Reasons e={e} prefs={prefs} />
        <TvChips e={e} />
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span className="truncate flex items-center gap-1.5">
          {st === "live" && <LiveBadge />}
          {st === "finished" && !e.result && <span className="shrink-0">Concluso{e.venue || e.phase ? " ·" : ""}</span>}
          {st !== "live" && <span className="truncate">{e.venue ?? e.phase ?? ""}</span>}
        </span>
        <span className="relative z-10 flex items-center gap-2">
          {!isLongResult(e) && <Result e={e} now={now} />}
          <VideoButton e={e} />
          <BellButton e={e} now={now} />
        </span>
      </div>
      {isLongResult(e) && <Result e={e} now={now} className="relative z-10 line-clamp-3 -mt-1" />}
    </article>
  );
}

/** Canale non ancora annunciato: lo diciamo invece di lasciare il vuoto. */
function TvTbd() {
  return <span className="inline-flex items-center gap-1 italic"><TvIcon />TV da confermare</span>;
}

/** Riga compatta stile tabellone. */
export function EventRow({ e, prefs, now, showSport = false, inGroup = false, groupTier = 0, groupName, withDate = false, showComp = false }: { e: SportEvent; prefs: Prefs; now: number; showSport?: boolean; inGroup?: boolean; groupTier?: number; groupName?: string; withDate?: boolean; showComp?: boolean }) {
  const st = statusOf(e, now);
  const mine = matchReason(prefs, e);
  const fav = mine === "team" || mine === "athlete" || mine === "competition";
  const italiansCount = athletesOf(e).filter((a) => a.italian).length;
  const hot = prefs.hotMoments !== false ? hotReason(e) : null;
  const marks = e.homeId && e.awayId && hasMark(e.homeId) && hasMark(e.awayId) ? [e.homeId, e.awayId] : null;
  return (
    // la riga si adatta allo spazio che ha (colonna stretta del calendario su PC compresa), non alla larghezza dello schermo
    <div className="@container border-t border-line first:border-t-0">
    <div className="relative grid grid-cols-[56px_1fr_auto] @[34rem]:grid-cols-[64px_1fr_auto_auto] items-center gap-3 @[34rem]:gap-4 px-3.5 sm:px-4 py-3 bg-navy-900 hover:bg-navy-800 transition-colors">
      <span className={`font-display font-extrabold text-sm tabular-nums flex items-center gap-1.5 ${st === "live" ? "text-rose-soft" : st === "finished" ? "text-muted" : ""}`}>
        {st === "live" && <span className="live-dot" />}
        {withDate ? (
          <span className="leading-tight">
            <span className="block whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-gold-tx">{shortDay(dayKey(new Date(e.start)))}</span>
            {dayKey(new Date(e.start)).slice(0, 4) !== dayKey(new Date(now)).slice(0, 4) && (
              <span className="block text-[10px] font-bold text-muted">{dayKey(new Date(e.start)).slice(0, 4)}</span>
            )}
            {e.timeTbd ? <span className="sr-only">orario da definire</span> : hhmm(e.start)}
            <EndHint e={e} st={st} />
          </span>
        ) : e.timeTbd ? (
          <span className="text-[11px] font-bold leading-tight text-muted">da<br />definire<span className="sr-only"> l&apos;orario</span></span>
        ) : (
          <span className="leading-tight">
            {timeLabel(e, true)}
            <EndHint e={e} st={st} />
          </span>
        )}
      </span>
      <span className="min-w-0">
        <Link href={href(e)} className={`font-semibold text-[14px] leading-snug after:absolute after:inset-0 ${fav ? "text-rose-soft" : ""} ${st === "finished" ? "opacity-70" : ""}`}>
          {fav && "♥ "}
          {showSport && <span aria-hidden>{sportOf(e.sportId).emoji} </span>}
          {marks && (
            <span className="inline-flex -space-x-1 align-[-2px] mr-1.5" aria-hidden>
              <TeamDot id={marks[0]} />
              <TeamDot id={marks[1]} />
            </span>
          )}
          {(inGroup && !(e.homeId && e.awayId) ? rowTitle(e.title, competitionOf(e.competitionId).name, groupName, [sportOf(e.sportId).name, competitionOf(e.competitionId).short ?? ""]) : e.title).replace(" – ", "\u00a0– ").replace(/ (U\d\d|Primavera|Women)\b/g, "\u00a0$1")}
        </Link>
        {hot && st !== "finished" && <small className="block text-xs font-semibold text-rose-soft mt-0.5 truncate">🔥 {hot}</small>}
        <small className="block text-xs text-muted mt-0.5 truncate">
          {[
            showComp && compLabel(e),
            // "Semifinali" sotto "Europei di pallamano: semifinali" non aggiunge nulla
            e.phase && !sameText(e.title).includes(sameText(e.phase))
              ? // nel gruppo «Tour de Ski» la fase «Tour de Ski – Les Rousses» è «Les Rousses»
                inGroup ? rowTitle(e.phase, competitionOf(e.competitionId).name) : e.phase
              : // senza fase da mostrare, una gara singola dice almeno dove si corre («Częstochowa»)
                !(e.homeId && e.awayId) && placeOf(e),
            // nelle partite le squadre si vedono già (stemmi, bandiere): la 🇮🇹 da sola non aggiunge nulla
            e.italians && (italiansCount ? `🇮🇹 ${italiansCount === 1 ? athletesOf(e).find((a) => a.italian)!.name : `${italiansCount} italiani`}` : !(e.homeId && e.awayId) && "🇮🇹"),
            e.laQual && "🎟️ LA 2028",
            eventTier(e) !== groupTier && eventTier(e) >= 2 && (showComp ? tierIcon(eventTier(e)) : `${tierIcon(eventTier(e))} ${tierLabel(eventTier(e), competitionOf(e.competitionId).name)}`),
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
        {st !== "finished" && <span className="@[34rem]:hidden block text-xs text-muted mt-0.5">{e.tv.length ? <TvLabel e={e} className="max-w-full" /> : <TvTbd />}</span>}
        {isLongResult(e) && <Result e={e} now={now} className="relative z-10 mt-1.5 line-clamp-3" />}
      </span>
      <span className="hidden @[34rem]:flex justify-end text-[11px] text-muted max-w-[170px]">
        {e.tv.length ? <TvLabel e={e} wrap /> : st !== "finished" ? <TvTbd /> : null}
      </span>
      <span className="relative z-10 flex items-center gap-2 justify-end">
        {!isLongResult(e) && <Result e={e} now={now} className="text-sm" />}
        <VideoButton e={e} compact />
        <BellButton e={e} now={now} compact />
      </span>
    </div>
    </div>
  );
}

/** Nome breve della competizione, se il titolo non lo dice già. */
const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function compLabel(e: SportEvent): string | null {
  const c = competitionOf(e.competitionId);
  const name = c.short ?? c.name;
  if (e.title.toLowerCase().startsWith(c.name.toLowerCase()) || e.title.toLowerCase().startsWith(`${name.toLowerCase()} · `)) return null;
  // in fila per orario manca l'intestazione del gruppo: «Doppio femminile · CdM» non dice di che sport è
  const sport = sportOf(e.sportId).name;
  if (isSportInitials(name, sport)) return sport;
  return e.homeId || norm(name).includes(norm(sport)) || norm(e.title).includes(norm(sport)) ? name : `${sport} · ${name}`;
}

/** Tutti gli eventi in fila per orario, con sport e competizione su ogni riga. */
export function TimeList({ events, prefs, now }: { events: SportEvent[]; prefs: Prefs; now: number }) {
  const [showDone, setShowDone] = useState(false);
  const all = [...events].sort((a, b) => Number(!!a.timeTbd) - Number(!!b.timeTbd) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  // Quelli già finiti si raccolgono in cima in una riga sola, se sono tanti e c'è ancora altro da vedere.
  const done = all.filter((e) => statusOf(e, now) === "finished");
  const fold = done.length >= 3 && done.length < all.length;
  const sorted = fold && !showDone ? all.filter((e) => statusOf(e, now) !== "finished") : all;
  // Linea «Adesso» tra ciò che è già iniziato e ciò che deve ancora iniziare (solo se ci sono entrambi).
  const nowIso = new Date(now).toISOString();
  const cut = sorted.findIndex((e) => !e.timeTbd && e.start > nowIso);
  const showNow = cut > 0 && sorted.slice(0, cut).some((e) => !e.timeTbd);
  return (
    <section className="rounded-2xl border border-line overflow-hidden">
      {fold && (
        <button type="button" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}
          className="w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-2.5 bg-navy-950 text-xs font-semibold text-muted hover:text-fg">
          <span>✓ {done.length} già conclusi</span>
          <span className="font-display text-gold-tx">{showDone ? "Nascondi" : "Mostra"}</span>
        </button>
      )}
      {sorted.map((e, i) => (
        <Fragment key={e.id}>
          {showNow && i === cut && (
            <div className="flex items-center gap-2 px-3.5 sm:px-4 py-1.5 border-t border-line bg-navy-950 text-[11px] font-bold uppercase tracking-wider text-rose-soft">
              <span className="live-dot" aria-hidden />
              Adesso · {hhmm(nowIso)}
              <span className="h-px flex-1 bg-rose-soft/40" aria-hidden />
            </div>
          )}
          <EventRow e={e} prefs={prefs} now={now} showSport showComp />
        </Fragment>
      ))}
    </section>
  );
}

/** Interruttore «Per sport / Per orario» (la scelta vale per tutte le liste e resta salvata). */
export function ViewSwitch({ className = "" }: { className?: string }) {
  const [mode, setMode] = useViewMode();
  return (
    <div role="group" aria-label="Come ordinare gli eventi" className={`inline-flex shrink-0 rounded-full border border-line p-0.5 text-xs font-semibold ${className}`}>
      {([["sport", "Per sport"], ["time", "Per orario"]] as const).map(([k, label]) => (
        <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
          className={`rounded-full px-3 py-1.5 transition-colors ${mode === k ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Lista di eventi nella vista scelta: gruppi per competizione oppure fila unica per orario. */
export function EventList({ events, prefs, now, groups, className = "space-y-3" }: { events: SportEvent[]; prefs: Prefs; now: number; groups?: SportEvent[][]; className?: string }) {
  const [mode] = useViewMode();
  if (mode === "time") return <TimeList events={events} prefs={prefs} now={now} />;
  return (
    <div className={className}>
      {(groups ?? groupByCompetition(events)).map((g) => (
        <CompetitionGroup key={g[0].id} events={g} prefs={prefs} now={now} />
      ))}
    </div>
  );
}

/** Dentro un gruppo "Europei di cross", "Europei di cross – U20 donne" diventa "U20 donne". */
/** Al posto dell'ora, quando non è ancora stata comunicata: meglio dirlo che mostrare un trattino. */
function TbdTime() {
  return <span className="inline-block text-sm font-bold leading-tight opacity-80 max-w-[7rem] text-center">Orario da definire</span>;
}

/** Per confronti: «Trieste → Trieste» e «Trieste – Trieste» dicono la stessa cosa. */
const sameText = (t: string) => t.toLowerCase().replace(/\s*[→–-]\s*/g, " – ");

/** La località di una gara, se non è già nel titolo: «St. Moritz (Svizzera)» → «St. Moritz». */
function placeOf(e: SportEvent): string | undefined {
  const parts = (e.venue ?? "").split(/[,()]/).map((x) => x.trim()).filter(Boolean);
  const t = sameText(e.title);
  // «Centro storico, Bolzano» sotto «San Silvestro di Bolzano»: il posto è già detto
  if (!parts.length || parts.some((x) => t.includes(sameText(x)))) return undefined;
  return parts[0].length <= 28 ? parts[0] : undefined;
}

export function rowTitle(title: string, comp: string, group?: string, prefixes: string[] = []): string {
  // sotto l'intestazione «MotoGP» la riga «MotoGP · Gran Premio del Qatar · Sprint» è «Gran Premio del Qatar · Sprint»
  const pre = prefixes.find((x) => x && title.toLowerCase().startsWith(`${x.toLowerCase()} · `));
  if (pre) return title.slice(pre.length + 3);
  // nella pagina «Giro d'Italia» la riga «Giro d'Italia, 1ª tappa: Trieste – Trieste» è «1ª tappa: Trieste – Trieste»
  if (group && title.toLowerCase().startsWith(group.toLowerCase())) {
    const rest = title.slice(group.length).replace(/^\s*(?:[,:·]|[–-](?=\s))\s*/, "");
    if (rest && rest !== title.slice(group.length)) return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  const m = title.match(/^(.+?)(?:\s[–-]\s|:\s)(.+)$/);
  // "Coppa del Mondo ciclocross" e "Coppa del Mondo di ciclocross" sono la stessa cosa
  // e "Coppa del Mondo – 3ª giornata" nel gruppo "Coppa del Mondo di pattinaggio di velocità" è "3ª giornata"
  const words = (t: string) => t.toLowerCase().split(/[^a-zà-ú0-9]+/).filter((w) => w.length > 2);
  if (!m) return title;
  const head = words(m[1]);
  const inComp = new Set(words(comp));
  // "America's Cup e Louis Vuitton Cup": qui il nome serve a capire quale delle due
  if (head.length < 2 || !head.every((w) => inComp.has(w)) || (/ e /.test(comp) && words(m[1]).join(" ") !== words(comp).join(" "))) return title;
  return m[2].charAt(0).toUpperCase() + m[2].slice(1);
}

/** «F1» per «Formula 1»: la sigla della competizione non è che lo sport abbreviato. */
function isSportInitials(comp: string, sport: string): boolean {
  return comp.toLowerCase() === sport.split(/\s+/).map((w) => w[0]).join("").toLowerCase();
}

/** "Sci alpino · Coppa del Mondo di sci alpino" → "Coppa del Mondo di sci alpino". */
export function groupTitle(sport: string, comp: string): string {
  if (isSportInitials(comp, sport)) return sport;
  return comp.toLowerCase().includes(sport.toLowerCase()) ? comp : `${sport} · ${comp}`;
}

export function CompetitionGroup({ events, prefs, now }: { events: SportEvent[]; prefs: Prefs; now: number }) {
  const e0 = events[0];
  const comp = competitionOf(e0.competitionId);
  const tier = Math.max(...events.map(eventTier));
  return (
    <section className="rounded-2xl border border-line overflow-hidden">
      <header className="flex items-center gap-2.5 px-4 py-2.5 bg-navy-800 font-display font-bold text-[13px]">
        <span aria-hidden>{sportOf(e0.sportId).emoji}</span>
        <span className="truncate">{groupTitle(sportOf(e0.sportId).name, comp.name)}</span>
        {tier >= 2 && (
          <TierBadge tier={tier} name={comp.name} className="ml-auto text-[11px] font-sans font-semibold" />
        )}
      </header>
      {events.map((e) => (
        <EventRow key={e.id} e={e} prefs={prefs} now={now} inGroup groupTier={tier} />
      ))}
    </section>
  );
}

export function groupByCompetition(events: SportEvent[]): SportEvent[][] {
  const map = new Map<string, SportEvent[]>();
  for (const e of events) {
    const k = `${e.sportId}|${e.competitionId}`;
    map.set(k, [...(map.get(k) ?? []), e]);
  }
  return [...map.values()].sort((a, b) => a[0].start.localeCompare(b[0].start));
}

/** Sotto l'orario d'inizio, piccola: quando finisce, più o meno. */
function EndHint({ e, st }: { e: SportEvent; st: string }) {
  const end = st === "finished" ? null : expectedEnd(e);
  if (!end) return null;
  return (
    <span className="block text-[10px] font-semibold text-muted whitespace-nowrap">
      <span aria-hidden>→ </span><span className="sr-only">fine prevista verso le </span>{end.label}
    </span>
  );
}
