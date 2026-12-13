"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { addDays, dayNum, isWeekend, longDate, weekdayShort } from "@/lib/time";
import { COVERAGE } from "@/data/events";

export function DayStrip({
  today,
  selected,
  hrefFor,
  counts,
  before = 3,
  after = 13,
}: {
  today: string;
  selected: string;
  hrefFor: (key: string) => string;
  counts?: (key: string) => number;
  before?: number;
  after?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const days = Array.from({ length: before + after + 1 }, (_, i) => addDays(today, i - before));

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[data-selected=true]");
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [selected]);

  return (
    <div ref={ref} className="flex gap-2 overflow-x-auto scrollbar-none py-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x" role="tablist" aria-label="Scegli il giorno">
      {days.map((k) => {
        const on = k === selected;
        const isToday = k === today;
        const n = counts?.(k) ?? 0;
        const off = (!!COVERAGE.from && k < COVERAGE.from) || (!!COVERAGE.to && k > COVERAGE.to);
        return (
          <Link
            key={k}
            href={hrefFor(k)}
            scroll={false}
            role="tab"
            aria-selected={on}
            data-selected={on}
            className={`snap-center shrink-0 w-[60px] sm:w-16 py-2.5 rounded-2xl border text-center transition-colors relative ${
              on
                ? "bg-gradient-to-br from-claret-hi to-claret border-transparent text-white on-color shadow-lg shadow-claret/30"
                : off
                  ? "border-dashed border-line text-muted hover:text-fg hover:border-line-strong"
                  : isWeekend(k)
                    ? "border-gold/35 text-muted hover:text-fg"
                    : "border-line text-muted hover:text-fg hover:border-line-strong"
            }`}
          >
            <span className="sr-only">
              {longDate(k)}{isToday ? " (oggi)" : ""}: {n > 0 ? `${n} ${n === 1 ? "evento" : "eventi"}` : off ? "fuori dal calendario di matchday" : "nessun evento"}
            </span>
            <span aria-hidden className="block text-[11px] font-semibold">{isToday ? "OGGI" : weekdayShort(k)}</span>
            <b aria-hidden className={`block font-display text-[22px] font-extrabold leading-7 ${on ? "text-white" : off ? "text-muted" : "text-ink"}`}>{dayNum(k)}</b>
            {n > 0 && (
              <span aria-hidden className={`absolute -top-1.5 -right-1 min-w-5 h-5 px-1 rounded-full text-[10px] font-bold grid place-items-center ${on ? "bg-white text-claret" : "bg-gold text-deep"}`}>
                {n}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
