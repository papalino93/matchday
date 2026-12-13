/**
 * Ciò che Google legge prima che parta JavaScript: le viste vere dipendono dalle preferenze salvate nel
 * browser, quindi lato server si vedrebbe solo lo scheletro di caricamento. Qui c'è il contenuto essenziale
 * (titolo, data, canali TV, programma) come fallback del Suspense, più i dati strutturati schema.org.
 */
import type { SportEvent } from "@/lib/types";
import { allBigEvents, type BigEvent } from "@/lib/big-events";
import { competitionOf } from "@/data/competitions";
import { sportOf } from "@/data/sports";
import { TEAM_BY_ID } from "@/data/entities";
import { dayKey, longDate } from "@/lib/time";
import { timeLabel } from "@/lib/events";
import { headTitle } from "@/lib/describe";
import { SITE_URL } from "@/lib/site";

const json = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json(data) }} />;
}

function when(e: SportEvent): string {
  const k = dayKey(new Date(e.start));
  return `${longDate(k)} ${k.slice(0, 4)}${e.timeTbd ? "" : `, ore ${timeLabel(e)}`}`;
}

/** Ora italiana con fuso esplicito («2026-12-13T17:00:00+01:00»): Google mostra l'orario giusto. */
function romeIso(iso: string): string {
  const d = new Date(iso);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  const local = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  const off = Math.round((local - d.getTime()) / 60000);
  const sign = off >= 0 ? "+" : "-";
  const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, "0");
  const mm = String(Math.abs(off) % 60).padStart(2, "0");
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour === "24" ? "00" : parts.hour}:${parts.minute}:${parts.second}${sign}${hh}:${mm}`;
}

export function eventJsonLd(e: SportEvent) {
  const c = competitionOf(e.competitionId);
  const sport = sportOf(e.sportId);
  const team = (id?: string) => (id && TEAM_BY_ID[id] ? { "@type": "SportsTeam", name: TEAM_BY_ID[id].name } : undefined);
  const tv = e.tv.length ? ` In TV: ${e.tv.map((t) => t.name).join(", ")}.` : "";
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: headTitle(e),
    description: `${sport.name} · ${c.name}${e.phase ? ` · ${e.phase}` : ""} · ${when(e)}.${tv}`,
    startDate: e.timeTbd || e.dateApprox ? dayKey(new Date(e.start)) : romeIso(e.start),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    sport: sport.name,
    url: `${SITE_URL}/evento/${encodeURIComponent(e.id)}`,
    inLanguage: "it",
    ...(e.venue ? { location: { "@type": "Place", name: e.venue, address: e.venue } } : {}),
    ...(team(e.homeId) ? { homeTeam: team(e.homeId) } : {}),
    ...(team(e.awayId) ? { awayTeam: team(e.awayId) } : {}),
    superEvent: { "@type": "SportsEvent", name: c.name },
  };
}

/** Intestazione dell'evento senza nulla che dipenda dal browser: è quella che vede Google. */
export function EventFallback({ e }: { e: SportEvent }) {
  const c = competitionOf(e.competitionId);
  const sport = sportOf(e.sportId);
  return (
    <article className="pt-6 max-w-3xl mx-auto" aria-busy="true">
      <p className="text-sm text-muted mb-4">&nbsp;</p>
      <header className="rounded-[28px] p-6 sm:p-8 border border-line hero-plain">
        <p className="text-sm text-muted">{sport.emoji} {sport.name}</p>
        <p className="font-display font-bold text-balance">{c.name}{e.phase ? ` · ${e.phase}` : ""}</p>
        <h1 className="text-3xl sm:text-[40px] font-black leading-tight mt-6 text-balance">{e.title}</h1>
        <p className="mt-4 text-ink-soft">{when(e)}</p>
        {e.venue && <p className="text-sm text-muted mt-1">📍 {e.venue}</p>}
        {e.tv.length > 0 && <p className="text-sm mt-3">📺 In TV: {e.tv.map((t) => t.name).join(", ")}</p>}
        {e.description && <p className="text-sm text-muted mt-3 leading-relaxed">{e.description}</p>}
      </header>
    </article>
  );
}

/** Programma di un grande evento in testo semplice, per Google e per chi non ha ancora caricato la pagina. */
export function BigEventFallback({ b }: { b: BigEvent }) {
  const sport = sportOf(b.sportId);
  return (
    <div className="pt-6" aria-busy="true">
      <p className="tag text-gold-tx">{sport.emoji} {sport.name}</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-1 text-balance">{b.name}</h1>
      <p className="text-muted mt-2 max-w-2xl">
        {`Programma completo con date, orari in ora italiana e canali TV${b.venue ? ` · ${b.venue}` : ""}${b.italians ? " · italiani in gara" : ""}.`}
      </p>
      <ul className="mt-6 space-y-2 text-sm">
        {b.events.map((e) => (
          <li key={e.id}>
            <a href={`/evento/${encodeURIComponent(e.id)}`} className="hover:underline">
              <span className="text-muted">{when(e)}</span> · {e.title}
              {e.tv.length ? <span className="text-muted"> · {e.tv.map((t) => t.name).join(", ")}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function bigEventJsonLd(b: BigEvent) {
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: b.name,
    sport: sportOf(b.sportId).name,
    startDate: b.from,
    endDate: b.to,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: `${SITE_URL}/grandi-eventi/${encodeURIComponent(b.slug)}`,
    inLanguage: "it",
    ...(b.venue ? { location: { "@type": "Place", name: b.venue, address: b.venue } } : {}),
    subEvent: b.events.slice(0, 50).map((e) => ({
      "@type": "SportsEvent",
      name: headTitle(e),
      startDate: e.timeTbd || e.dateApprox ? dayKey(new Date(e.start)) : romeIso(e.start),
      url: `${SITE_URL}/evento/${encodeURIComponent(e.id)}`,
    })),
  };
}

/** Elenco dei grandi eventi con link: Google trova da qui tutte le pagine dedicate. */
export function BigEventsFallback() {
  const fmt = (k: string) => `${longDate(k)} ${k.slice(0, 4)}`;
  return (
    <div className="pt-6" aria-busy="true">
      <h1 className="text-3xl sm:text-4xl font-black text-balance">Grandi eventi</h1>
      <p className="text-muted mt-2 max-w-2xl">Mondiali, Europei, grandi giri e finali: programma, italiani in gara e canali TV.</p>
      <ul className="mt-6 space-y-2 text-sm">
        {allBigEvents().map((b) => (
          <li key={b.slug}>
            <a href={`/grandi-eventi/${encodeURIComponent(b.slug)}`} className="hover:underline">
              {sportOf(b.sportId).emoji} {b.name} <span className="text-muted">· {b.from === b.to ? fmt(b.from) : `${fmt(b.from)} – ${fmt(b.to)}`}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "matchday",
  alternateName: "matchday · agenda sportiva",
  url: `${SITE_URL}/`,
  inLanguage: "it",
  description: "Lo sport in TV giorno per giorno: partite e gare con orari in ora italiana e canali TV.",
};
