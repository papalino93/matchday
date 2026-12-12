"use client";

import Link from "next/link";
import type { SportEvent } from "@/lib/types";
import { daysBetween, dayKey, relativeLabel } from "@/lib/time";
import { eventById } from "@/data/events";
import { sportOf } from "@/data/sports";
import { timeLabel } from "@/lib/events";
import type { Prefs } from "@/lib/prefs";

export const LA28_START = "2028-07-14";

export function OlympicCountdown({ now, compact = false }: { now: number; compact?: boolean }) {
  const today = dayKey(new Date(now));
  const days = daysBetween(today, LA28_START);
  return (
    <Link
      href="/olimpiadi"
      className="block rounded-2xl border border-gold/35 p-4 bg-[radial-gradient(400px_200px_at_100%_0%,rgba(173,150,101,.18),transparent_60%)] bg-navy-900 hover:border-gold/60 transition-colors"
    >
      <p className="tag text-gold-hi">🏅 Los Angeles 2028 · mancano</p>
      <div className={`flex gap-2 mt-3 ${compact ? "" : ""}`}>
        <div className="flex-1 rounded-xl bg-indigo text-center py-2">
          <b className="block font-display text-2xl font-black tabular-nums">{Math.max(days, 0)}</b>
          <span className="text-[10px] text-muted">giorni</span>
        </div>
        <div className="flex-1 rounded-xl bg-indigo text-center py-2">
          <b className="block font-display text-2xl font-black">14</b>
          <span className="text-[10px] text-muted">luglio 2028</span>
        </div>
      </div>
    </Link>
  );
}

export function UpcomingReminders({ prefs, now }: { prefs: Prefs; now: number }) {
  const list = prefs.reminders
    .map((id) => eventById(id))
    .filter((e): e is SportEvent => !!e && new Date(e.start).getTime() > now)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 5);
  const today = dayKey(new Date(now));
  return (
    <div className="rounded-2xl border border-line bg-navy-900 p-4">
      <p className="tag text-gold-hi mb-2">🔔 Prossimi promemoria</p>
      {list.length ? (
        <ul className="space-y-2 text-sm">
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/evento/${encodeURIComponent(e.id)}`} className="flex gap-2 hover:text-white text-[#c5cddc]">
                <span className="tabular-nums font-semibold text-white shrink-0">
                  {relativeLabel(dayKey(new Date(e.start)), today).replace(/^(\w+) .*/, "$1")} {timeLabel(e, true)}
                </span>
                <span className="truncate">{sportOf(e.sportId).emoji} {e.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Tocca la campanella su un evento per aggiungerlo.</p>
      )}
    </div>
  );
}
