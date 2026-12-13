"use client";

import Link from "next/link";
import type { Prefs } from "@/lib/prefs";
import { ATHLETE_BY_ID, TEAM_BY_ID } from "@/data/entities";
import { competitionShort } from "@/data/competitions";
import { sportOf } from "@/data/sports";

/** Riga "Cosa segui": rende visibile e modificabile in un tocco quello che decide i tuoi eventi. */
export function FollowingBar({ prefs, className = "" }: { prefs: Prefs; className?: string }) {
  const items: string[] = [
    ...prefs.teams.map((id) => TEAM_BY_ID[id]?.name).filter(Boolean),
    ...prefs.athletes.map((id) => ATHLETE_BY_ID[id]?.name).filter(Boolean),
    ...prefs.favCompetitions.map((id) => competitionShort(id)),
  ] as string[];
  if (prefs.italyNational) items.push("🇮🇹 Nazionali");
  if (prefs.laQualifiers) items.push("🎟️ Qualifiche LA 2028");
  const always = Object.entries(prefs.sports).filter(([, s]) => s.level === "always").map(([id]) => sportOf(id).name);
  const never = Object.values(prefs.sports).filter((s) => s.level === "never").length;
  const shown = [...items, ...always.map((n) => `${n}: tutto`)];
  const empty = !prefs.teams.length && !prefs.athletes.length && !prefs.favCompetitions.length;

  return (
    <div className={`flex items-center gap-3 rounded-2xl border border-line bg-fg/[0.03] px-3.5 py-2.5 ${className}`}>
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        <span className="tag text-gold-tx mr-2">Cosa segui</span>
        {empty ? (
          <span className="text-muted">Nessuna squadra o atleta ancora: scegli i tuoi preferiti e quali sport vedere.</span>
        ) : (
          <span className="text-ink-soft">
            {shown.slice(0, 4).join(" · ")}
            {shown.length > 4 && <span className="text-muted" title={shown.slice(4).join(" · ")}> · +{shown.length - 4} {shown.length === 5 ? "altro" : "altri"}</span>}
            {never > 0 && <span className="text-muted"> · {never} sport {never === 1 ? "nascosto" : "nascosti"}</span>}
          </span>
        )}
      </div>
      <Link
        href="/preferenze"
        className="shrink-0 rounded-full bg-gold text-deep font-display font-bold text-[13px] px-3.5 py-2 hover:bg-gold-hi"
      >
        {empty ? "Scegli" : "Modifica"}
      </Link>
    </div>
  );
}
