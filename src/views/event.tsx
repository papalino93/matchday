"use client";

import { hotReason } from "@/lib/hot";
import { showToast } from "@/components/toast";
import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import { toggleIn, usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { dayKey, longDateY } from "@/lib/time";
import { eventTier, isItalyNational, matchReason, sportPref, type SportPref } from "@/lib/prefs";
import { athletesOf, dateNote, expectedEnd, googleCalendarUrl, headTitle, statusOf, timeLabel } from "@/lib/events";
import { buildIcs } from "@/lib/ics";
import { eventById } from "@/data/events";
import { sportInText, sportOf } from "@/data/sports";
import { competitionOf } from "@/data/competitions";
import { TEAM_BY_ID } from "@/data/entities";
import { BellButton, Chip, EmptyState, LiveBadge, Result, SportIcon, TierBadge, TvIcon } from "@/components/ui";
import { Crest } from "@/components/event-views";
import { VideoLinks } from "@/components/videos";
import { bigEventOf } from "@/lib/big-events";

const REASON_TEXT: Record<string, string> = {
  team: "Segui una delle squadre",
  athlete: "Segui uno degli atleti",
  competition: "Segui questa competizione",
  italy: "Segui le nazionali italiane",
  reminder: "Hai attivato il promemoria",
  included: "Hai aggiunto questa competizione",
  always: "Segui sempre questo sport",
  big: "È un grande evento di uno sport che segui",
  laqual: "Segui le qualificazioni per LA 2028",
  hot: "È un momento caldo per l'Italia",
};

function FollowButton({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`text-xs font-display font-bold rounded-full px-3 py-1.5 border transition-colors ${
        on ? "bg-claret-hi/20 text-rose-soft border-claret-hi/40" : "border-line-strong hover:bg-fg/5"
      }`}>
      {on ? `♥ Segui già ${label}` : `+ Segui ${label}`}
    </button>
  );
}

export function EventView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [prefs, update] = usePrefs();
  const now = useNow();
  const [copied, setCopied] = useState(false);
  // livello che lo sport aveva prima di «Nascondi tutto», per poterlo rimettere con «Annulla»
  const [prevSport, setPrevSport] = useState<SportPref | null>(null);
  const e = eventById(decodeURIComponent(id));

  if (!e)
    return (
      <div className="pt-10">
        <EmptyState title="Evento non trovato" heading>
          Potrebbe essere stato spostato o rimosso dal calendario. <Link href="/" className="underline">Torna a Oggi</Link>.
        </EmptyState>
      </div>
    );

  const comp = competitionOf(e.competitionId);
  const sport = sportOf(e.sportId);
  const st = statusOf(e, now);
  // con una sola gara la pagina del grande evento direbbe le stesse cose di questa
  const hub = ((h) => (h && h.events.length > 1 ? h : undefined))(bigEventOf(e.id));
  const reason = matchReason(prefs, e);
  const reasonLabel = (r: string) => {
    const names =
      r === "team" ? [e.homeId, e.awayId].filter((t): t is string => !!t && prefs.teams.includes(t)).map((t) => TEAM_BY_ID[t]?.name).filter(Boolean)
      : r === "athlete" ? athletesOf(e).filter((a) => prefs.athletes.includes(a.id)).map((a) => a.name)
      : [];
    if (!names.length) return `✓ ${REASON_TEXT[r]}`;
    return `♥ Segui ${names.length > 2 ? `${names.slice(0, 2).join(", ")} e altri ${names.length - 2}` : names.join(" e ")}`;
  };
  const tier = eventTier(e);
  const teams = [e.homeId, e.awayId].filter((x): x is string => !!x && !!TEAM_BY_ID[x]);
  const athletes = athletesOf(e);
  const k = dayKey(new Date(e.start));
  const today = dayKey(new Date(now));
  const origin = window.location.origin;

  const downloadIcs = () => {
    const blob = new Blob([buildIcs([e], { origin, alarmMinutes: prefs.reminderMinutes })], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `matchday-${e.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const shareUrl = `${origin}/evento/${encodeURIComponent(e.id)}`;
  const shareText = `${sport.emoji} ${headTitle(e)} · ${longDateY(k, today)}${e.timeTbd ? " (orario da definire)" : `, ore ${timeLabel(e)}`}${e.tv.length ? ` · 📺 ${e.tv.slice(0, 2).map((t) => t.name).join(", ")}` : ""}`;
  // wa.me apre l'app WhatsApp su telefono e WhatsApp Web/Desktop sul computer
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const share = async () => {
    const url = shareUrl;
    const text = shareText;
    if (navigator.share) {
      try {
        await navigator.share({ title: headTitle(e), text, url });
      } catch {
        /* annullato */
      }
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="pt-6 max-w-3xl mx-auto">
      <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push("/"))} className="text-sm text-muted hover:text-fg mb-4">
        ← Indietro
      </button>

      <header className={`rounded-[28px] p-6 sm:p-8 border ${tier >= 2 ? "border-gold/40" : "border-line"} hero-plain`}>
        <div className="flex items-center gap-3 flex-wrap">
          <SportIcon sportId={e.sportId} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted flex flex-wrap items-center gap-x-2">{sport.name} <TierBadge tier={tier} name={comp.name} className="text-xs" /></p>
            <p className="font-display font-bold text-balance">{comp.name}{e.phase ? ` · ${e.phase}` : ""}</p>
          </div>
        </div>
        {e.homeId && e.awayId && TEAM_BY_ID[e.homeId] && TEAM_BY_ID[e.awayId] && (
          <div className="flex items-center gap-3 mt-6" aria-hidden>
            <Crest id={e.homeId} />
            <span className="font-display font-bold text-sm text-muted">vs</span>
            <Crest id={e.awayId} />
          </div>
        )}
        <h1 className="text-3xl sm:text-[40px] font-black leading-tight mt-6 text-balance">{e.title.replace(" – ", "\u00a0– ").replace(/ (U\d\d|Primavera|Women)\b/g, "\u00a0$1")}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4">
          <span className="font-display font-extrabold text-2xl tabular-nums">{timeLabel(e)}</span>
          <span className="text-ink-soft">{longDateY(k, today)}</span>
          {st === "live" && <LiveBadge />}
          {st === "finished" && <span className="tag text-muted">Concluso</span>}
          <Result e={e} now={now} className="text-lg" />
        </div>
        {st !== "finished" && expectedEnd(e) && (
          <p className="text-sm text-ink-soft mt-2">
            Fine prevista verso le <b className="font-display tabular-nums">{expectedEnd(e)!.label}</b>
            <span className="block text-xs text-muted mt-0.5">{expectedEnd(e)!.official ? "" : "Stima: "}{expectedEnd(e)!.note}.</span>
          </p>
        )}
        {dateNote(e) && <p className="text-sm text-gold-tx mt-2">ⓘ {dateNote(e)}</p>}
        <div className="flex flex-wrap gap-1.5 mt-5">
          {hotReason(e) && st !== "finished" && <Chip tone="live">🔥 {hotReason(e)}</Chip>}
          {reason && <Chip tone="fav">{reasonLabel(reason)}</Chip>}
          {isItalyNational(e) && reason !== "italy" && <Chip tone="it">🇮🇹 Nazionale italiana</Chip>}
          {e.italians && !isItalyNational(e) && !(e.homeId && e.awayId) && <Chip tone="it">🇮🇹 Italiani in gara</Chip>}
        </div>
        {e.laQual && (
          <Link href="/olimpiadi#qualifiche" className="mt-4 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 hover:bg-gold/15">
            <span aria-hidden className="text-xl leading-none mt-0.5">🎟️</span>
            <span className="min-w-0 text-sm">
              <b className="block font-display text-gold-tx">Vale per Los Angeles 2028</b>
              <span className="text-ink-soft">{e.laQual}</span>
              <span className="block text-xs text-gold-tx mt-1">Tutte le gare di qualificazione →</span>
            </span>
          </Link>
        )}
      </header>

      <div className="flex flex-wrap gap-2 mt-5">
        {e.videos?.length ? (
          <a href="#rivedi" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/5">
            <svg viewBox="0 0 28 20" aria-hidden className="w-5"><rect width="28" height="20" rx="5.5" fill="#ff0033" /><path d="M11.2 6v8l7-4z" fill="#fff" /></svg>
            {e.videos.length > 1 ? `${e.videos.length} video` : "Video"}
          </a>
        ) : null}
        {st !== "finished" && (
          <div className="flex items-center gap-2 rounded-full border border-line pl-4 pr-1 py-1">
            <span className="text-sm font-semibold">{prefs.reminders.includes(e.id) ? "Promemoria attivo" : "Promemoria"}</span>
            <BellButton e={e} now={now} compact />
          </div>
        )}
        {/* a gara finita metterla in calendario non serve */}
        {st !== "finished" && (
          <>
            <a href={googleCalendarUrl(e, origin)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/5">
              📅 Google Calendar
            </a>
            <button type="button" onClick={downloadIcs} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/5">
              ⬇️ File .ics (Apple, Outlook)
            </button>
          </>
        )}
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366]/50 bg-[#25D366]/10 px-4 py-2 text-sm font-semibold hover:bg-[#25D366]/20">
          <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-[#25D366]"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" /></svg>
          WhatsApp
        </a>
        <button type="button" onClick={share} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/5">
          {copied ? "✓ Link copiato" : "↗ Condividi"}
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        <section className="rounded-2xl border border-line bg-navy-900 p-5">
          <h2 className="tag text-gold-tx mb-3">Dove vederlo</h2>
          {e.tv.length ? (
            <ul className="space-y-2">
              {e.tv.map((t) => (
                <li key={t.name} className="flex items-center justify-between gap-2">
                  <span className="font-semibold inline-flex items-center gap-1.5"><TvIcon />{t.name.replace(/\bdiscovery\+/gi, "discovery+")}</span>
                  {t.free ? <Chip tone="free">In chiaro</Chip> : <Chip>Abbonamento</Chip>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted"><span className="font-semibold text-fg">TV da confermare.</span> Il canale non è ancora stato annunciato: lo aggiungiamo appena è ufficiale.</p>
          )}
        </section>
        <section className="rounded-2xl border border-line bg-navy-900 p-5">
          <h2 className="tag text-gold-tx mb-3">{e.homeId && e.awayId ? "Dove si gioca" : "Dove"}</h2>
          <p className="font-semibold">
            {/* senza stadio una partita dice almeno chi gioca in casa; la fase («8ª giornata») non è un luogo */}
            {e.venue ?? (e.homeId && e.awayId ? `In casa: ${TEAM_BY_ID[e.homeId]?.name ?? e.title.split(" – ")[0]}` : e.phase) ?? "Sede non indicata"}
          </p>
          <p className="text-sm text-muted mt-1">Orario in ora italiana.</p>
        </section>
      </div>

      {hub && (
        <Link href={`/grandi-eventi/${hub.slug}`} className="mt-4 flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold/[0.07] px-4 py-3 hover:bg-gold/[0.12] transition-colors">
          <span aria-hidden className="text-2xl">🏆</span>
          <span className="flex-1 min-w-0">
            <span className="block text-xs text-muted">Fa parte di</span>
            <b className="font-display">{hub.name}</b>
            <span className="block text-sm text-ink-soft">
              Tutti i {hub.events.length} appuntamenti, italiani in gara e canali TV
            </span>
          </span>
          <span aria-hidden className="text-gold-tx font-bold">→</span>
        </Link>
      )}

      {st === "finished" && e.recap && (
        <section className="mt-6 rounded-2xl border border-line bg-navy-900 p-5">
          <h2 className="tag text-gold-tx mb-2">Com&apos;è andata</h2>
          {prefs.noSpoiler && !prefs.revealed.includes(e.id) ? (
            <button type="button" onClick={() => update((p) => ({ ...p, revealed: [...p.revealed.slice(-200), e.id] }))}
              className="text-sm text-muted rounded-xl border border-dashed border-line-strong px-4 py-3 text-left hover:text-fg">
              👁 Nascosto per la modalità no-spoiler: tocca per leggere il resoconto.
            </button>
          ) : (
            <p className="text-[17px] leading-relaxed text-ink-soft whitespace-pre-line">{e.recap}</p>
          )}
        </section>
      )}

      {e.description && (
        <section className="mt-6">
          <h2 className="tag text-gold-tx mb-2">Il contesto</h2>
          {st === "finished" && prefs.noSpoiler && !prefs.revealed.includes(e.id) ? (
            // a gara finita il testo può raccontare com'è andata: con il no-spoiler resta coperto
            <button type="button" onClick={() => update((p) => ({ ...p, revealed: [...p.revealed.slice(-200), e.id] }))}
              className="text-sm text-muted rounded-xl border border-dashed border-line-strong px-4 py-3 text-left hover:text-fg">
              👁 Nascosto per la modalità no-spoiler: tocca per leggere com&apos;è andata.
            </button>
          ) : (
            <p className="text-[17px] leading-relaxed text-ink-soft">{e.description}</p>
          )}
        </section>
      )}

      {e.videos?.length ? <VideoLinks videos={e.videos} className="mt-6" /> : null}

      {(teams.length > 0 || athletes.length > 0) && (
        <section className="mt-6">
          <h2 className="tag text-gold-tx mb-3">In gara</h2>
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => (
              <FollowButton key={t} label={TEAM_BY_ID[t].name} on={prefs.teams.includes(t)}
                onClick={() => update((p) => ({ ...p, teams: toggleIn(p.teams, t) }))} />
            ))}
            {athletes.map((a) => (
              <FollowButton key={a.id} label={a.name} on={prefs.athletes.includes(a.id)}
                onClick={() => update((p) => ({ ...p, athletes: toggleIn(p.athletes, a.id) }))} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 flex flex-wrap gap-2 items-center">
        <FollowButton label={comp.name} on={prefs.favCompetitions.includes(comp.id)}
          onClick={() => update((p) => ({ ...p, favCompetitions: toggleIn(p.favCompetitions, comp.id) }))} />
        <Link href={`/preferenze#sport-${e.sportId}`} className="text-xs text-muted hover:text-fg underline">
          Preferenze: {sport.name}
        </Link>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-fg/[0.03] p-4" aria-labelledby="hide-h">
        <h2 id="hide-h" className="tag text-muted mb-2">Non ti interessa?</h2>
        {prefs.competitions[comp.id] === "exclude" || sportPref(prefs, e.sportId).level === "never" ? (
          <p className="text-sm text-ink-soft flex flex-wrap items-center gap-x-3 gap-y-2">
            {sportPref(prefs, e.sportId).level === "never" ? `Hai nascosto tutto lo sport: ${sport.name}.` : `Hai nascosto «${comp.name}».`}
            <button type="button" className="underline text-gold-tx"
              onClick={() => update((p) => {
                const competitions = { ...p.competitions };
                delete competitions[comp.id];
                const sports = { ...p.sports };
                if (sportPref(p, e.sportId).level === "never") {
                  if (prevSport) sports[e.sportId] = prevSport;
                  else delete sports[e.sportId];
                }
                return { ...p, competitions, sports };
              })}>
              Annulla
            </button>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-full border border-line px-3.5 py-2 text-[13px] font-semibold text-ink-soft hover:bg-fg/5"
              onClick={() => { update((p) => ({ ...p, competitions: { ...p.competitions, [comp.id]: "exclude" }, favCompetitions: p.favCompetitions.filter((x) => x !== comp.id) })); showToast(`Non vedrai più «${comp.name}» tra i tuoi eventi.`); }}>
              🙈 Nascondi {comp.name}
            </button>
            <button type="button" className="rounded-full border border-line px-3.5 py-2 text-[13px] font-semibold text-ink-soft hover:bg-fg/5"
              onClick={() => { setPrevSport(prefs.sports[e.sportId] ?? null); update((p) => ({ ...p, sports: { ...p.sports, [e.sportId]: { ...sportPref(p, e.sportId), level: "never" } } })); showToast(`Non vedrai più eventi di ${sportInText(sport.name)} (lo riattivi in Preferenze).`); }}>
              Nascondi tutto lo sport: {sport.name}
            </button>
          </div>
        )}
        <p className="text-xs text-muted mt-2">Le squadre, gli atleti e le nazionali che segui restano sempre visibili.</p>
      </section>

      {e.sources?.length ? (
        <p className="text-xs text-muted mt-8">
          Fonti:{" "}
          {e.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">{s.label}</a>
            </span>
          ))}
        </p>
      ) : null}
    </article>
  );
}
