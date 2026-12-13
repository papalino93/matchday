"use client";

import type { ReactNode } from "react";
import type { SportEvent, Tier } from "@/lib/types";
import { sportOf } from "@/data/sports";
import { toggleIn, usePrefs } from "@/lib/store";
import { statusOf } from "@/lib/events";
import { getAccount } from "@/lib/account";
import { showToast } from "./toast";

export function SportIcon({ sportId, size = "md" }: { sportId: string; size?: "sm" | "md" | "lg" }) {
  const s = sportOf(sportId);
  const cls = size === "lg" ? "size-12 text-2xl rounded-2xl" : size === "sm" ? "size-6 text-[13px] rounded-lg" : "size-8 text-base rounded-[10px]";
  return (
    <span className={`${cls} grid place-items-center bg-fg/[0.06] shrink-0`} aria-hidden title={s.name}>
      {s.emoji}
    </span>
  );
}

/**
 * L'importanza di un evento detta a parole, non con le stelle:
 * 3 = titolo internazionale (Mondiali, Europei, Olimpiadi), 2 = grande evento dello sport, 1 = stagione.
 */
export function tierLabel(tier: number, name = ""): string | null {
  if (tier >= 3) {
    if (/olimpi/i.test(name)) return "Olimpiadi";
    if (/mondial/i.test(name)) return "Mondiali";
    if (/europe/i.test(name)) return "Europei";
    return "Titolo internazionale";
  }
  return tier === 2 ? "Grande evento" : null;
}

export function tierIcon(tier: number): string {
  return tier >= 3 ? "🏆" : tier === 2 ? "⭐" : "";
}

/** Etichetta d'importanza: «🏆 Mondiali», «⭐ Grande evento»; niente per la stagione normale. */
export function TierBadge({ tier, name = "", className = "" }: { tier: Tier | number; name?: string; className?: string }) {
  const label = tierLabel(tier, name);
  if (!label) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-gold-tx font-semibold whitespace-nowrap ${className}`}>
      <span aria-hidden>{tierIcon(tier)}</span>
      {label}
    </span>
  );
}

type ChipTone = "default" | "gold" | "it" | "fav" | "free" | "live";
const TONES: Record<ChipTone, string> = {
  default: "bg-fg/[0.06] text-ink-soft",
  gold: "bg-gold/20 text-gold-tx",
  it: "bg-brunswick/70 text-mint",
  fav: "bg-claret-hi/20 text-rose-soft",
  free: "bg-fg/[0.06] text-mint",
  live: "bg-claret-hi text-white",
};
export function Chip({ children, tone = "default", className = "" }: { children: ReactNode; tone?: ChipTone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Bandiera rotonda di una nazionale (SVG di flag-icons, MIT). */
export function Flag({ code, className = "size-4" }: { code: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG statici minuscoli, niente ottimizzazione
    <img src={`/flags/${code}.svg`} alt="" aria-hidden width={16} height={16} loading="lazy" decoding="async"
      className={`inline-block shrink-0 rounded-full object-cover ring-1 ring-fg/20 ${className}`} />
  );
}

/** Icona TV allineata al testo (l'emoji 📺 sta più in alto della riga). */
export function TvIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`size-[1.05em] shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1.5" y="4" width="13" height="9" rx="1.8" />
      <path d="M5.5 1.5 8 4l2.5-2.5" />
    </svg>
  );
}

/** Nome breve del canale: «Sportitalia (canale 60)» → «Sportitalia». */
export function tvShort(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, " ").trim().replace(/\bdiscovery\+/gi, "discovery+");
}

/** Canali in forma breve, senza doppioni («Rai 2 / Rai Sport · DAZN»). */
export function tvLine(e: SportEvent, max = 3): string {
  return [...new Set(e.tv.map((t) => tvShort(t.name)))].slice(0, max).join(" · ");
}

/** Canali TV di un evento: icona + nomi, sempre allineati. */
export function TvLabel({ e, max = 3, className = "", wrap = false }: { e: SportEvent; max?: number; className?: string; wrap?: boolean }) {
  if (!e.tv.length) return null;
  return (
    <span className={`inline-flex items-center gap-1 min-w-0 ${className}`}>
      {wrap ? (
        // in colonna stretta il canale va a capo invece di essere tagliato, con l'icona attaccata al testo
        <span className="line-clamp-2 text-right">
          <TvIcon className="inline align-[-0.17em] mr-1" />
          {tvLine(e, max)}
        </span>
      ) : (
        <>
          <TvIcon />
          <span className="truncate">{tvLine(e, max)}</span>
        </>
      )}
      <span className="sr-only">{e.tv.some((t) => t.free) ? " (in chiaro)" : ""}</span>
    </span>
  );
}

export function TvChips({ e, max = 3 }: { e: SportEvent; max?: number }) {
  if (!e.tv.length) return null;
  return (
    <Chip>
      <TvIcon />
      {tvLine(e, max)}
      {e.tv.some((t) => t.free) && <span className="text-mint ml-1">· in chiaro</span>}
    </Chip>
  );
}

export function BellButton({ e, now, compact = false }: { e: SportEvent; now: number; compact?: boolean }) {
  const [prefs, update] = usePrefs();
  const on = prefs.reminders.includes(e.id);
  const past = statusOf(e, now) === "finished";
  if (past) return null;
  return (
    <button
      type="button"
      onClick={(ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        update((p) => ({ ...p, reminders: toggleIn(p.reminders, e.id) }));
        if (on) return showToast("Promemoria rimosso.");
        const u = getAccount().user;
        const ways = u ? [u.telegramNotify && u.telegram ? "Telegram" : "", u.pushDevices ? "notifiche" : ""].filter(Boolean) : [];
        if (ways.length)
          showToast(
            e.timeTbd
              ? `🔔 Fatto: quando l'orario sarà ufficiale ti avvisiamo ${prefs.reminderMinutes} minuti prima su ${ways.join(" e ")}.`
              : `🔔 Ti avvisiamo ${prefs.reminderMinutes} minuti prima su ${ways.join(" e ")}.`,
          );
        else if (u) showToast("🔔 Promemoria salvato. Attiva Telegram o le notifiche per riceverlo.", { href: "/account", cta: "Attiva" });
        else showToast("🔔 Promemoria salvato. Per riceverlo accedi oppure collega il calendario del telefono (Preferenze).", { href: "/account", cta: "Attiva gli avvisi" });
      }}
      aria-pressed={on}
      aria-label={`Promemoria: ${e.title}`}
      title={on ? "Promemoria attivo" : "Aggiungi promemoria"}
      className={`${compact ? "size-8" : "size-9"} shrink-0 rounded-full grid place-items-center border transition-all active:scale-90 ${
        on ? "bg-gold text-deep border-transparent" : "border-line text-muted hover:text-fg hover:border-line-strong"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" strokeLinejoin="round" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Risultato con modalità no-spoiler. */
export function Result({ e, now, className = "" }: { e: SportEvent; now: number; className?: string }) {
  const [prefs, update] = usePrefs();
  const st = statusOf(e, now);
  if (st !== "finished" || !e.result) return null;
  const hidden = prefs.noSpoiler && !prefs.revealed.includes(e.id);
  if (hidden)
    return (
      <button
        type="button"
        onClick={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          update((p) => ({ ...p, revealed: [...p.revealed.slice(-200), e.id] }));
        }}
        aria-label={`Mostra il risultato di ${e.title}`}
        className={`font-display font-bold text-[11px] text-muted bg-fg/[0.06] hover:bg-fg/10 px-2.5 py-1.5 rounded-lg whitespace-nowrap ${className}`}
      >
        👁 Risultato
      </button>
    );
  if (isLongResult(e))
    return <span className={`block text-[13px] leading-snug text-ink-soft ${className}`}>🏁 {e.result}</span>;
  return (
    <span className={`font-display font-extrabold bg-fg/[0.08] px-2.5 py-1 rounded-lg tabular-nums ${className}`}>{e.result}</span>
  );
}

/** Risultati lunghi (podi, classifiche) vanno su una riga a parte, non nel riquadro del punteggio. */
export function isLongResult(e: SportEvent): boolean {
  return (e.result?.length ?? 0) > 14;
}

export function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 tag text-rose-soft">
      <span className="live-dot" /> Live
    </span>
  );
}

export function SectionTitle({ children, count, action }: { children: ReactNode; count?: number; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 mt-10 mb-4">
      <h2 className="tag !text-[12px] text-muted whitespace-nowrap">
        {children}
        {count !== undefined && <span className="font-normal"> · {count}</span>}
      </h2>
      <span className="h-px flex-1 bg-line" />
      {action}
    </div>
  );
}

export function EmptyState({ title, children, heading }: { title: string; children?: ReactNode; heading?: boolean }) {
  // `heading`: è il contenuto principale della pagina (es. «Evento non trovato»), quindi fa da h1
  const Title = heading ? "h1" : "p";
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong p-8 text-center">
      <Title className="font-display font-bold text-lg">{title}</Title>
      {children && <div className="text-sm text-muted mt-2 max-w-md mx-auto">{children}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="pt-6 space-y-6" aria-busy="true" aria-label="Caricamento">
      <div className="flex gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-[72px] w-16" />
        ))}
      </div>
      <div className="grid md:grid-cols-[1.4fr_1fr] gap-5">
        <Skeleton className="h-64 rounded-[28px]" />
        <Skeleton className="h-64 rounded-[28px]" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    </div>
  );
}
