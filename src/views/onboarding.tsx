"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/lib/store";
import { OTHER_SPORTS, TOP_SPORTS } from "@/data/sports";
import { sportPref } from "@/lib/prefs";
import { FavoritesPicker, LevelPicker, Toggle } from "@/components/pref-controls";

const STEPS = ["Sport", "Preferiti", "Opzioni"];

export function OnboardingView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs, update] = usePrefs();
  const [step, setStep] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const popular = TOP_SPORTS;
  const others = OTHER_SPORTS;

  const finish = () => {
    update((p) => ({ ...p, onboarded: true }));
    router.push("/");
  };
  const next = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else finish();
  };

  const row = (s: (typeof TOP_SPORTS)[number]) => (
    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 border-t border-line first:border-t-0">
      <span className="text-xl w-7 text-center" aria-hidden>{s.emoji}</span>
      <span className="flex-1 min-w-[110px] font-semibold">{s.name}</span>
      <LevelPicker name={s.name} value={sportPref(prefs, s.id).level}
        onChange={(level) => update((p) => ({ ...p, sports: { ...p.sports, [s.id]: { ...sportPref(p, s.id), level, ...(level === "big" ? { minTier: 2 as const } : {}) } } }))} />
    </li>
  );

  return (
    <div className="pt-6 max-w-2xl mx-auto">
      <ol className="flex gap-2 mb-6" aria-label="Passaggi">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button type="button" onClick={() => i <= step && setStep(i)} disabled={i > step}
              aria-current={i === step ? "step" : undefined}
              className="w-full text-left disabled:cursor-default">
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-gold" : "bg-fg/10"}`} />
              <span className={`block text-xs font-semibold mt-2 ${i === step ? "text-fg" : "text-muted"}`}>{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Quali sport segui?</h1>
          <p className="text-muted mt-2 leading-relaxed">
            <b className="text-fg">Sempre</b>: tutti gli eventi. <b className="text-fg">Grandi eventi</b>: i momenti
            clou di ogni sport (Super Bowl, Sei Nazioni, Slam, grandi giri, Mondiali, Olimpiadi…) e, in automatico,
            ogni volta che un italiano si gioca qualcosa di grosso. <b className="text-fg">Mai</b>: non lo vedi. Potrai
            affinare tutto dopo.
          </p>
          <ul className="mt-5 rounded-2xl border border-line bg-navy-900 px-4">{popular.map(row)}</ul>
          <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}
            className="mt-4 text-sm font-semibold text-gold-tx hover:underline">
            {showAll ? "Nascondi gli altri sport" : `Mostra gli altri ${others.length} sport, dalla A alla Z →`}
          </button>
          {showAll && (
            <>
              <p className="text-sm text-muted mt-3">Di base ne vedi solo i grandi eventi: Mondiali, Olimpiadi e i momenti clou di ogni sport.</p>
              <ul className="mt-3 rounded-2xl border border-line bg-navy-900 px-4">{others.map(row)}</ul>
            </>
          )}
        </section>
      )}

      {step === 1 && (
        <section>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Squadre, atleti, competizioni</h1>
          <p className="text-muted mt-2 mb-5 leading-relaxed">
            I preferiti compaiono sempre, anche se lo sport è su «Grandi eventi». Il calcio femminile entra solo se
            lo aggiungi (es. Fiorentina Femminile); lo stesso vale per le giovanili, come la Fiorentina Primavera.
          </p>
          <FavoritesPicker />
        </section>
      )}

      {step === 2 && (
        <section>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Ultimi ritocchi</h1>
          <div className="mt-5 rounded-2xl border border-line bg-navy-900 px-4 divide-y divide-line">
            <Toggle id="ob-italy" checked={prefs.italyNational} onChange={(v) => update((p) => ({ ...p, italyNational: v }))}
              label="🇮🇹 Segui tutte le nazionali italiane" hint="In ogni sport, maschili e femminili." />
            <Toggle id="ob-laqual" checked={prefs.laQualifiers} onChange={(v) => update((p) => ({ ...p, laQualifiers: v }))}
              label="🎟️ Qualificazioni per LA 2028" hint="Le gare che assegnano i posti per le Olimpiadi di Los Angeles, in tutti gli sport olimpici." />
            <Toggle id="ob-weekend" checked={prefs.weekendAll} onChange={(v) => update((p) => ({ ...p, weekendAll: v }))}
              label="Nel weekend mostra tutti gli sport" hint="Sabato e domenica vedi anche tutto il resto, con i tuoi eventi in evidenza." />
            <Toggle id="ob-spoiler" checked={prefs.noSpoiler} onChange={(v) => update((p) => ({ ...p, noSpoiler: v }))}
              label="Modalità no-spoiler" hint="Risultati nascosti finché non li apri: utile se guardi in differita." />
          </div>
        </section>
      )}

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 z-30 mt-8 flex items-center justify-between gap-3 rounded-full bg-navy-900/95 backdrop-blur-md border border-line shadow-lg shadow-black/10 p-2 pl-5">
        <button type="button" onClick={finish} className="text-sm text-muted hover:text-fg">Salta</button>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-full border border-line-strong px-5 py-2.5 font-display font-semibold text-sm hover:bg-fg/5">
              Indietro
            </button>
          )}
          <button type="button" onClick={next} className="rounded-full bg-gold text-deep px-6 py-2.5 font-display font-bold text-sm hover:bg-gold-hi">
            {step < STEPS.length - 1 ? "Avanti →" : "Fatto, vai a Oggi"}
          </button>
        </div>
      </div>
    </div>
  );
}
