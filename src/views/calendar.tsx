"use client";

import Link from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useSearchParams } from "next/navigation";
import { usePrefs } from "@/lib/store";
import { useNow } from "@/lib/clock";
import { addDays, dayKey, isValidDayKey, longDate, monthName, weekday } from "@/lib/time";
import { matchReason } from "@/lib/prefs";
import { COVERAGE, eventsOfDay } from "@/data/events";
import { sportOf } from "@/data/sports";
import { EventList, ViewSwitch } from "@/components/event-views";
import { EmptyState } from "@/components/ui";
import { DataNotice } from "@/components/notices";

const WD = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

function monthKey(k: string) {
  return k.slice(0, 7);
}
function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export function CalendarView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs] = usePrefs();
  const now = useNow();
  const params = useSearchParams();
  const today = dayKey(new Date(now));
  const qd = params.get("d");
  const selected = isValidDayKey(qd) ? qd : today;
  const qm = params.get("m");
  const month = qm && /^\d{4}-(0[1-9]|1[0-2])$/.test(qm) ? qm : monthKey(selected);

  const first = `${month}-01`;
  const lead = (weekday(first) + 6) % 7; // lunedì = 0
  const gridStart = addDays(first, -lead);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const lastRowNeeded = cells.slice(35).some((k) => monthKey(k) === month);
  const shown = lastRowNeeded ? cells : cells.slice(0, 35);

  const mineOf = (k: string) => eventsOfDay(k).filter((e) => matchReason(prefs, e));
  const selEvents = mineOf(selected);
  const [y, m] = month.split("-").map(Number);
  const link = (d: string, mo = month) => `/calendario?m=${mo}&d=${d}`;
  /** Giorni senza dati: prima dell'inizio o dopo l'ultimo aggiornamento del calendario. */
  const uncovered = (k: string) => (!!COVERAGE.from && k < COVERAGE.from) || (!!COVERAGE.to && k > COVERAGE.to);

  return (
    <div className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tag text-gold-tx">Calendario · i tuoi eventi</p>
          <h1 className="text-3xl sm:text-4xl font-black mt-1 capitalize">{monthName(m)} {y}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href={link(`${shiftMonth(month, -1)}-01`, shiftMonth(month, -1))} scroll={false} aria-label="Mese precedente" className="size-10 rounded-full border border-line grid place-items-center hover:bg-fg/5">←</Link>
          <Link href={link(today, monthKey(today))} scroll={false} className="h-10 px-4 rounded-full border border-line grid place-items-center text-[13px] font-display font-semibold hover:bg-fg/5">Oggi</Link>
          <Link href={link(`${shiftMonth(month, 1)}-01`, shiftMonth(month, 1))} scroll={false} aria-label="Mese successivo" className="size-10 rounded-full border border-line grid place-items-center hover:bg-fg/5">→</Link>
        </div>
      </div>
      <DataNotice day={COVERAGE.from && first < COVERAGE.from ? first : `${month}-28`} />

      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-6 mt-6 items-start">
        <div className="rounded-3xl border border-line bg-navy-900 p-2 sm:p-4">
          <div className="grid grid-cols-7 text-center tag text-muted py-2">
            {WD.map((d, i) => <span key={d} className={i >= 5 ? "text-gold-tx" : ""}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {shown.map((k) => {
              const inMonth = monthKey(k) === month;
              const ev = mineOf(k);
              const sports = [...new Set(ev.map((e) => e.sportId))];
              const on = k === selected;
              const isToday = k === today;
              const off = uncovered(k);
              return (
                <Link
                  key={k}
                  href={link(k)}
                  scroll={false}
                  aria-current={on ? "date" : undefined}
                  className={`relative min-h-[64px] sm:min-h-[92px] rounded-xl sm:rounded-2xl p-1.5 sm:p-2 flex flex-col border transition-colors ${
                    on
                      ? "bg-gradient-to-br from-claret-hi to-claret border-transparent text-white on-color"
                      : !inMonth
                        ? "border-transparent opacity-70"
                        : off
                          ? "border-dashed border-line text-muted hover:border-line-strong"
                          : "border-line hover:border-line-strong bg-fg/[0.02]"
                  }`}
                >
                  <span className="sr-only">
                    {longDate(k)}{isToday ? " (oggi)" : ""}: {ev.length ? `${ev.length} ${ev.length === 1 ? "evento" : "eventi"}` : off ? "fuori dal calendario di matchday" : "nessun evento"}
                  </span>
                  <span className="flex items-start justify-between gap-0.5" aria-hidden>
                    <span className={`font-display font-extrabold text-sm sm:text-base leading-none pt-0.5 ${isToday && !on ? "text-gold-tx" : ""}`}>
                      {Number(k.slice(8))}
                    </span>
                    {ev.length > 0 && (
                      <span aria-hidden className={`text-[9px] sm:text-[10px] font-bold rounded-full min-w-3.5 sm:min-w-4 h-3.5 sm:h-4 px-1 grid place-items-center leading-none max-sm:absolute max-sm:-top-1.5 max-sm:-right-1.5 max-sm:ring-2 max-sm:ring-navy-950 ${on ? "bg-white text-claret" : "bg-gold text-deep"}`}>
                        {ev.length}
                      </span>
                    )}
                  </span>
                  {ev.length > 0 && (
                    <>
                      <span className="mt-auto flex flex-wrap gap-0.5 text-[11px] sm:text-sm leading-none" aria-hidden>
                        {sports.slice(0, 3).map((s, i) => <span key={s} className={i === 2 ? "hidden sm:inline" : ""}>{sportOf(s).emoji}</span>)}
                        {sports.length > 2 && <span className="text-[10px] text-ink-soft sm:hidden">+{sports.length - 2}</span>}
                        {sports.length > 3 && <span className="text-[10px] text-ink-soft hidden sm:inline">+{sports.length - 3}</span>}
                      </span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <section aria-labelledby="sel-day" className="lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h2 id="sel-day" className="font-display font-extrabold text-xl">{longDate(selected)}</h2>
            <Link href={selected === today ? "/" : `/?d=${selected}`} className="text-sm text-gold-tx hover:underline shrink-0">Apri la giornata →</Link>
          </div>
          {selEvents.length ? (
            <>
              <div className="mb-3 flex justify-end">
                <ViewSwitch />
              </div>
              <EventList events={selEvents} prefs={prefs} now={now} />
            </>
          ) : (
            <EmptyState title={uncovered(selected) ? "Giorno fuori dal calendario di matchday." : "Nessun tuo evento in questo giorno."}>
              {eventsOfDay(selected).length > 0 && (
                <Link href={selected === today ? "/" : `/?d=${selected}`} className="underline">
                  Ci sono {eventsOfDay(selected).length} altri eventi: guardali →
                </Link>
              )}
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
