"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { usePrefs, toggleIn } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { bigEvents, findBigEvent, maxTier, type BigEvent } from "@/lib/big-events";
import { dayKey, daysBetween, dayNum, longDateY, monthName, weekdayShort } from "@/lib/time";
import { sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { EventRow } from "@/components/event-views";
import { Chip, EmptyState, SectionTitle, SportIcon, TierBadge, TvIcon, tvShort } from "@/components/ui";
import type { SportEvent, Tier } from "@/lib/types";
import { VideoLinks } from "@/components/videos";
import { hotReason } from "@/lib/hot";
import { statusOf } from "@/lib/events";
import { eventTier } from "@/lib/prefs";

/** Il livello più basso dell'evento: nelle righe si segna solo ciò che sta sopra (la tappa finale, la finale). */
const minTier = (b: BigEvent) => Math.min(...b.events.map(eventTier));

const LA28 = Date.UTC(2028, 6, 15, 2, 0);

function range(b: BigEvent) {
  const [, m1, d1] = b.from.split("-").map(Number);
  const [y2, m2, d2] = b.to.split("-").map(Number);
  if (b.from === b.to) return `${d1} ${monthName(m1)} ${y2}`;
  if (m1 === m2) return `${d1}–${d2} ${monthName(m2)} ${y2}`;
  return `${d1} ${monthName(m1)} – ${d2} ${monthName(m2)} ${y2}`;
}

function statusLabel(b: BigEvent, today: string): { text: string; live: boolean } {
  if (today >= b.from && today <= b.to) return { text: "In corso", live: true };
  if (today > b.to) return { text: "Concluso", live: false };
  const n = daysBetween(today, b.from);
  return { text: n === 1 ? "Domani" : n < 60 ? `Tra ${n} giorni` : `Tra ${Math.round(n / 30)} mesi`, live: false };
}

/** Sfondo per sport: atmosfera diversa a seconda della disciplina. */
function heroBg(sportId: string) {
  const s = sportOf(sportId);
  if (s.olympic === "winter" || /sci|biathlon|slittino|bob|skeleton|pattinaggio|curling|hockey/.test(sportId))
    return "hero-winter";
  if (/nuoto|tuffi|pallanuoto|vela|canottaggio|canoa|surf|nuoto-artistico/.test(sportId))
    return "hero-water";
  if (/calcio|rugby|hockey-prato|football/.test(sportId))
    return "hero-field";
  return "hero-claret";
}

/** Il momento caldo di un grande evento (es. «Italia U17 in finale»), se c'è e non è ancora passato. */
function bigHot(b: BigEvent): string | null {
  const now = Date.now();
  for (const e of b.events) {
    if (new Date(e.start).getTime() + 3 * 3600e3 < now) continue;
    const h = hotReason(e);
    if (h) return h;
  }
  return null;
}

/** Il nome della competizione aggiunge qualcosa solo se ha parole che il titolo non dice già. */
function sameName(comp: string, title: string, sport = ""): boolean {
  const words = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const inTitle = new Set(words(title));
  // lo sport è già scritto sopra: «Europei di pattinaggio di velocità» sotto «Europei allround e sprint» non aggiunge nulla
  const inSport = new Set(words(sport));
  return words(comp).every((w) => inTitle.has(w) || inSport.has(w));
}

function BigCard({ b, today, followed }: { b: BigEvent; today: string; followed: boolean }) {
  const st = statusLabel(b, today);
  const comp = competitionOf(b.competitionId);
  const hot = bigHot(b);
  return (
    <Link
      href={`/grandi-eventi/${b.slug}`}
      className={`group relative flex flex-col gap-3 rounded-[var(--radius-card)] border p-5 transition-colors ${heroBg(b.sportId)} ${
        st.live ? "border-claret-hi/70" : "border-line hover:border-line-strong"
      }`}
    >
      <div className="flex items-center gap-3">
        <SportIcon sportId={b.sportId} />
        <span className="text-sm text-muted truncate">{sportOf(b.sportId).name}</span>
        <TierBadge tier={maxTier(b) as Tier} name={b.name} className="ml-auto text-xs" />
      </div>
      <div>
        <h3 className="text-xl font-black leading-tight text-balance group-hover:text-gold-tx transition-colors">{b.name}</h3>
        {/* «Grandi giri · Giro, Tour, Vuelta» sotto «Giro d'Italia»: basta «Grandi giri» */}
        {!sameName(comp.name, b.name, sportOf(b.sportId).name) && <p className="text-sm text-muted mt-0.5">{comp.name.split(" · ")[0]}</p>}
      </div>
      <p className="text-sm text-ink-soft">
        {range(b)}
        {b.venue && <> · {b.venue}</>}
      </p>
      {hot && <p className="text-sm font-semibold text-rose-soft">🔥 {hot}</p>}
      <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-1">
        <Chip tone={st.live ? "live" : "default"}>{st.live && <span className="live-dot mr-1" />}{st.text}</Chip>
        {b.italians && <Chip tone="it">🇮🇹 Italiani</Chip>}
        {followed && <Chip tone="fav">♥ Segui</Chip>}
        <span className="text-xs text-muted ml-auto">{b.events.length} {b.events.length === 1 ? "appuntamento" : "appuntamenti"}</span>
      </div>
    </Link>
  );
}

export function BigEventsView() {
  use(browser("La pagina usa l'ora del dispositivo."));
  const [prefs] = usePrefs();
  const now = useNow();
  const today = dayKey(new Date(now));
  const [onlyIt, setOnlyIt] = useState(false);
  const [sport, setSport] = useState("");
  const all = bigEvents(today);
  const sports = [...new Set(all.map((b) => b.sportId))].sort((a, b) => sportOf(a).name.localeCompare(sportOf(b).name));
  const list = all.filter((b) => (!onlyIt || b.italians) && (!sport || b.sportId === sport));
  const live = list.filter((b) => today >= b.from);
  const next = list.filter((b) => today < b.from);
  const byMonth = new Map<string, BigEvent[]>();
  for (const b of next) {
    const k = b.from.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), b]);
  }
  const laDays = Math.max(0, Math.ceil((LA28 - now) / 86400000));

  return (
    <div className="pt-6 space-y-8">
      <header>
        <p className="tag text-gold-tx">Grandi eventi</p>
        <h1 className="text-3xl sm:text-5xl font-black mt-1 tracking-tight">I grandi appuntamenti dello sport</h1>
        <p className="text-muted mt-2 max-w-2xl">Mondiali, Europei, grandi giri, finali: ogni evento ha la sua pagina con programma, italiani in gara e canali TV.</p>
      </header>

      <Link
        href="/olimpiadi"
        className="group relative block overflow-hidden rounded-[28px] border border-gold/40 p-6 sm:p-8 hero-gold"
      >
        <div aria-hidden className="absolute -right-6 -bottom-10 flex opacity-[0.14]">
          {["#0081C8", "#FCB131", "#fff", "#00A651", "#EE334E"].map((c, i) => (
            <span key={c} className="size-24 sm:size-32 rounded-full border-[10px] -ml-6" style={{ borderColor: c, marginTop: i % 2 ? 40 : 0 }} />
          ))}
        </div>
        <p className="tag text-gold-tx relative">Il grande obiettivo</p>
        <p className="relative font-display text-3xl sm:text-4xl font-black mt-2 leading-tight">Olimpiadi Los Angeles 2028</p>
        <p className="relative text-ink-soft mt-1">14–30 luglio 2028 · mancano <b className="text-fg tabular-nums">{laDays.toLocaleString("it-IT")}</b> giorni</p>
        <span className="relative inline-flex mt-4 rounded-full bg-gold text-deep font-display font-bold text-sm px-5 py-2.5 group-hover:bg-gold-hi">Vai alla pagina olimpica →</span>
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={onlyIt}
          onClick={() => setOnlyIt((v) => !v)}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${onlyIt ? "bg-fg text-bg border-transparent" : "border-line hover:border-line-strong"}`}
        >
          🇮🇹 Con italiani
        </button>
        <label htmlFor="be-sport" className="sr-only">Sport</label>
        <select id="be-sport" value={sport} onChange={(e) => setSport(e.target.value)}
          className="rounded-full border border-line bg-navy-900 px-4 py-2 text-sm focus:border-gold outline-none">
          <option value="">Tutti gli sport</option>
          {sports.map((s) => (
            <option key={s} value={s}>{sportOf(s).emoji} {sportOf(s).name}</option>
          ))}
        </select>
        <span className="text-sm text-muted ml-auto">{list.length} {list.length === 1 ? "evento" : "eventi"}</span>
      </div>

      {live.length > 0 && (
        <section>
          <SectionTitle count={live.length}>In corso</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {live.map((b) => <BigCard key={b.slug} b={b} today={today} followed={prefs.favCompetitions.includes(b.competitionId)} />)}
          </div>
        </section>
      )}

      {[...byMonth.entries()].map(([k, items]) => {
        const [y, m] = k.split("-").map(Number);
        return (
          <section key={k}>
            <SectionTitle count={items.length}>{`${monthName(m)} ${y}`.replace(/^./, (c) => c.toUpperCase())}</SectionTitle>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((b) => <BigCard key={b.slug} b={b} today={today} followed={prefs.favCompetitions.includes(b.competitionId)} />)}
            </div>
          </section>
        );
      })}
      {list.length === 0 && <EmptyState title="Nessun grande evento con questi filtri">Prova a togliere il filtro.</EmptyState>}
    </div>
  );
}

/* ---------- Pagina del singolo evento ---------- */
export function BigEventView() {
  use(browser("La pagina usa l'ora del dispositivo."));
  const { slug } = useParams<{ slug: string }>();
  const [prefs, update] = usePrefs();
  const now = useNow();
  const today = dayKey(new Date(now));
  const [onlyIt, setOnlyIt] = useState(false);
  const b = findBigEvent(decodeURIComponent(slug));

  if (!b)
    return (
      <div className="pt-10">
        <EmptyState title="Evento non trovato" heading>
          Forse è già concluso. <Link href="/grandi-eventi" className="underline">Vedi tutti i grandi eventi</Link>.
        </EmptyState>
      </div>
    );

  const st = statusLabel(b, today);
  const followed = prefs.favCompetitions.includes(b.competitionId);
  const startMs = new Date(b.events[0].start).getTime();
  const ms = Math.max(0, startMs - now);
  const cd = [Math.floor(ms / 86400000), Math.floor((ms % 86400000) / 3600000), Math.floor((ms % 3600000) / 60000)];
  const events = b.events.filter((e) => !onlyIt || e.italians);
  const days = new Map<string, typeof events>();
  for (const e of events) {
    const k = dayKey(new Date(e.start));
    days.set(k, [...(days.get(k) ?? []), e]);
  }
  const italianEvents = b.events.filter((e) => e.italians && dayKey(new Date(e.start)) >= today).slice(0, 4);
  const sources = new Map<string, string>();
  for (const e of b.events) for (const s of e.sources ?? []) if (sources.size < 6) sources.set(s.url, s.label);
  // il testo di presentazione: il prossimo appuntamento (meglio se con italiani); a evento finito, l'ultimo
  const withText = b.events.filter((e) => e.description);
  const nextWithText = withText.filter((e) => dayKey(new Date(e.start)) >= today);
  const introEvent = nextWithText.find((e) => e.italians) ?? nextWithText[0] ?? withText[withText.length - 1];
  // a gara finita il testo può contenere il risultato: col no-spoiler niente presentazione
  const introSpoils = prefs.noSpoiler && !!introEvent && statusOf(introEvent, now) === "finished" && !prefs.revealed.includes(introEvent.id);
  const intro = introSpoils ? undefined : introEvent?.description;
  const firstUpcoming = [...days.keys()].find((k) => k >= today);

  return (
    <div className="pt-6 space-y-8">
      <nav aria-label="Percorso" className="text-sm text-muted">
        <Link href="/grandi-eventi" className="hover:text-fg">Grandi eventi</Link> <span aria-hidden>›</span> <span className="text-fg/80">{b.name}</span>
      </nav>

      <header className={`relative overflow-hidden rounded-[28px] border border-line p-6 sm:p-10 ${heroBg(b.sportId)}`}>
        <span aria-hidden className="absolute right-4 sm:right-10 top-1/2 -translate-y-1/2 text-[120px] sm:text-[200px] opacity-[0.12] select-none">{sportOf(b.sportId).emoji}</span>
        <div className="relative flex items-center gap-3 flex-wrap">
          <SportIcon sportId={b.sportId} size="lg" />
          <div>
            <p className="text-sm text-muted">{sportOf(b.sportId).name}</p>
            <TierBadge tier={maxTier(b) as Tier} name={b.name} className="text-sm" />
          </div>
        </div>
        <h1 className="relative text-4xl sm:text-6xl font-black leading-[0.95] tracking-tight mt-5 text-balance max-w-3xl">{b.name}</h1>
        
        <p className="relative text-lg text-ink-soft mt-3">
          {range(b)}{b.venue && <> · {b.venue}</>}
        </p>
        <div className="relative flex flex-wrap items-center gap-2 mt-5">
          <Chip tone={st.live ? "live" : "default"}>{st.live && <span className="live-dot mr-1" />}{st.text}</Chip>
          {b.italians && <Chip tone="it">🇮🇹 Italiani in gara</Chip>}
          {b.tv.some((t) => t.free) && <Chip tone="gold">📺 Anche in chiaro</Chip>}
          {bigHot(b) && <Chip tone="fav">🔥 {bigHot(b)}</Chip>}
        </div>
        {today < b.from && (
          <div className="relative mt-6 flex gap-3" aria-label={`Mancano ${cd[0]} giorni, ${cd[1]} ore e ${cd[2]} minuti`}>
            {[["giorni", cd[0]], ["ore", cd[1]], ["min", cd[2]]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-black/25 border border-fg/10 px-4 py-3 min-w-[78px] text-center">
                <p className="font-display font-black text-3xl tabular-nums">{v}</p>
                <p className="text-xs text-muted uppercase tracking-wider">{l}</p>
              </div>
            ))}
          </div>
        )}
        <div className="relative flex flex-wrap gap-2.5 mt-6">
          <button
            type="button"
            aria-pressed={followed}
            onClick={() => update((p) => ({ ...p, favCompetitions: toggleIn(p.favCompetitions, b.competitionId) }))}
            className={`rounded-full font-display font-bold text-sm px-5 py-3 transition-colors ${followed ? "bg-fg text-bg" : "bg-gold text-deep hover:bg-gold-hi"}`}
          >
            {followed ? "♥ Lo segui: è nella tua agenda" : "♡ Segui tutto l'evento"}
          </button>
          {firstUpcoming && (
            <a href={`#giorno-${firstUpcoming}`} className="rounded-full border border-fg/20 hover:border-fg/40 font-display font-bold text-sm px-5 py-3">
              Vai al programma
            </a>
          )}
        </div>
      </header>

      {(intro || b.tv.length > 0) && (
        <section className="grid md:grid-cols-[1.4fr_1fr] gap-4">
          {intro && (
            <div className="rounded-[var(--radius-card)] border border-line bg-navy-900/60 p-5 sm:p-6">
              <p className="tag text-gold-tx">{nextWithText.length ? "Il prossimo appuntamento" : "Com'è andata"}</p>
              {introEvent && (
                <Link href={`/evento/${introEvent.id}`} className="block font-display font-bold mt-1 hover:text-gold-tx">
                  {introEvent.title} · {longDateY(dayKey(new Date(introEvent.start)), today)}
                </Link>
              )}
              <p className="mt-2 leading-relaxed text-ink-soft">{intro}</p>
            </div>
          )}
          {b.tv.length > 0 && (
            <div className="rounded-[var(--radius-card)] border border-line bg-navy-900/60 p-5 sm:p-6">
              <p className="tag text-gold-tx">Dove vederlo</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {b.tv.map((t) => (
                  <li key={t.name}><Chip tone={t.free ? "gold" : "default"}><TvIcon />{tvShort(t.name)}{t.free ? " · in chiaro" : ""}</Chip></li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {hubVideos(b).length > 0 && <VideoLinks videos={hubVideos(b)} />}

      {/* se gli italiani sono in tutte le gare la sezione ripeterebbe il programma qui sotto */}
      {italianEvents.length > 0 && b.events.some((e) => !e.italians) && (
        <section>
          <SectionTitle>🇮🇹 Da non perdere per l&apos;Italia</SectionTitle>
          <div className="rounded-[var(--radius-card)] border border-line bg-navy-900/60 divide-y divide-line">
            {italianEvents.map((e) => (
              <div key={e.id} className="px-2 sm:px-3">
                <p className="text-xs text-muted pt-3 px-2">{longDateY(dayKey(new Date(e.start)), today)}</p>
                <EventRow e={e} prefs={prefs} now={now} inGroup groupTier={minTier(b)} groupName={b.name} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <SectionTitle count={events.length}>Programma</SectionTitle>
          {b.italians && b.events.some((e) => !e.italians) && (
            <button type="button" aria-pressed={onlyIt} onClick={() => setOnlyIt((v) => !v)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${onlyIt ? "bg-fg text-bg border-transparent" : "border-line hover:border-line-strong"}`}>
              🇮🇹 Solo con italiani
            </button>
          )}
        </div>
        <div className="space-y-5">
          {[...days.entries()].map(([k, list]) => (
            <div key={k} id={`giorno-${k}`} className="scroll-mt-[calc(6rem+env(safe-area-inset-top))]">
              <h3 className={`sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-1 px-1 py-2 bg-navy-950/90 backdrop-blur font-display font-bold flex items-baseline gap-2 ${k < today ? "text-muted" : ""}`}>
                <span className="text-2xl tabular-nums">{dayNum(k)}</span>
                <span className="text-sm uppercase tracking-wider text-muted">{weekdayShort(k)} · {monthName(Number(k.slice(5, 7)))}</span>
                {k === today && <Chip tone="live">Oggi</Chip>}
              </h3>
              <div className="rounded-[var(--radius-card)] border border-line bg-navy-900/60 divide-y divide-line px-2 sm:px-3">
                {list.map((e) => <EventRow key={e.id} e={e} prefs={prefs} now={now} inGroup groupTier={minTier(b)} groupName={b.name} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {sources.size > 0 && (
        <section className="text-sm text-muted">
          <p className="font-semibold text-fg/80">Fonti</p>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {[...sources.entries()].map(([url, label]) => (
              <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">{label}</a></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** I video delle gare del grande evento, senza doppioni: al massimo quattro. */
function hubVideos(b: BigEvent): NonNullable<SportEvent["videos"]> {
  const seen = new Set<string>();
  return b.events.flatMap((e) => e.videos ?? []).filter((v) => !seen.has(v.id) && seen.add(v.id)).slice(0, 4);
}
