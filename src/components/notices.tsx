"use client";

import Link from "next/link";
import { COVERAGE } from "@/data/events";
import { longDate } from "@/lib/time";

/** «domenica 12 dicembre», con l'anno se il giorno guardato è in un altro anno. */
const withYear = (k: string, day: string) =>
  `${longDate(k).toLowerCase()}${k.slice(0, 4) === day.slice(0, 4) ? "" : ` ${k.slice(0, 4)}`}`;

export function DataNotice({ day }: { day?: string }) {
  if (day && COVERAGE.from && day < COVERAGE.from)
    return (
      <p role="note" className="text-xs text-muted bg-fg/[0.04] border border-line rounded-xl px-3 py-2 mt-4">
        Il calendario di matchday parte da {withYear(COVERAGE.from, day)}: per i giorni precedenti non abbiamo
        eventi.
      </p>
    );
  if (day && COVERAGE.to && day > COVERAGE.to)
    return (
      <p role="note" className="text-xs text-muted bg-fg/[0.04] border border-line rounded-xl px-3 py-2 mt-4">
        Il calendario è aggiornato fino a {withYear(COVERAGE.to, day)}: gli eventi successivi compariranno con
        i prossimi aggiornamenti.
      </p>
    );
  return null;
}

export function WelcomeCard() {
  return (
    <div className="rounded-[28px] p-6 sm:p-8 border border-gold/40 bg-[radial-gradient(600px_300px_at_100%_0%,rgba(173,150,101,.22),transparent_60%)] bg-navy-900">
      <p className="tag text-gold-tx">Benvenuto in matchday</p>
      <h1 className="text-3xl sm:text-4xl font-black leading-tight mt-2">La tua agenda sportiva, su misura.</h1>
      <p className="text-ink-soft mt-3 max-w-xl leading-relaxed">
        Scegli gli sport, le squadre e gli atleti che segui: ogni giorno trovi solo quello che ti interessa, con orari,
        canali TV e promemoria. Ci vogliono 30 secondi.
      </p>
      <div className="flex flex-wrap gap-3 mt-5">
        <Link href="/benvenuto" className="font-display font-bold rounded-full bg-gold text-deep px-5 py-3 hover:bg-gold-hi transition-colors">
          Personalizza ora →
        </Link>
        <Link href="/agenda" className="font-display font-semibold rounded-full border border-line-strong px-5 py-3 hover:bg-fg/5">
          Guarda prima l&apos;agenda
        </Link>
      </div>
    </div>
  );
}
