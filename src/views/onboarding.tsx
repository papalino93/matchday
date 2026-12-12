"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/lib/store";
import { SPORTS } from "@/data/sports";
import { sportPref } from "@/lib/prefs";
import { FavoritesPicker, LevelPicker, Toggle } from "@/components/pref-controls";

const STEPS = ["Sport", "Preferiti", "Opzioni"];

export function OnboardingView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs, update] = usePrefs();
  const [step, setStep] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const popular = SPORTS.filter((s) => s.group === "popolari");
  const others = SPORTS.filter((s) => s.group !== "popolari");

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

  const row = (s: (typeof SPORTS)[number]) => (
    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 border-t border-line first:border-t-0">
      <span className="text-xl w-7 text-center" aria-hidden>{s.emoji}</span>
      <span className="flex-1 min-w-[110px] font-semibold">{s.name}</span>
      <LevelPicker name={s.name} value={sportPref(prefs, s.id).level}
        onChange={(level) => update((p) => ({ ...p, sports: { ...p.sports, [s.id]: { ...sportPref(p, s.id), level } } }))} />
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
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-gold" : "bg-white/10"}`} />
              <span className={`block text-xs font-semibold mt-2 ${i === step ? "text-white" : "text-muted"}`}>{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Quali sport segui?</h1>
          <p className="text-muted mt-2 leading-relaxed">
            <b className="text-white">Sempre</b>: tutti gli eventi. <b className="text-white">Grandi eventi</b>: solo i
            momenti che contano (Slam, grandi giri, Olimpiadi, Mondiali…). <b className="text-white">Mai</b>: non lo
            vedi. Potrai affinare tutto dopo.
          </p>
          <ul className="mt-5 rounded-2xl border border-line bg-navy-900 px-4">{popular.map(row)}</ul>
          <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}
            className="mt-4 text-sm font-semibold text-gold-hi hover:underline">
            {showAll ? "Nascondi gli altri sport" : `Mostra altri ${others.length} sport (olimpici e non) →`}
          </button>
          {showAll && (
            <>
              <p className="text-sm text-muted mt-3">Di base li vedi solo a Olimpiadi, Mondiali ed Europei.</p>
              <ul className="mt-3 rounded-2xl border border-line bg-navy-900 px-4">{others.map(row)}</ul>
            </>
          )}
        </section>
      )}

      {step === 1 && (
        <section>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">Squadre, atleti, competizioni</h1>
          <p className="text-muted mt-2 mb-5 leading-relaxed">
            I preferiti compaiono sempre, anche se lo sport è su «Grandi eventi». Cerca anche squadre femminili e
            giovanili, come la Fiorentina Primavera.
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

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 z-30 mt-8 flex items-center justify-between gap-3 rounded-full bg-navy-900/90 backdrop-blur border border-line p-2 pl-5">
        <button type="button" onClick={finish} className="text-sm text-muted hover:text-white">Salta</button>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-full border border-line-strong px-5 py-2.5 font-display font-semibold text-sm hover:bg-white/5">
              Indietro
            </button>
          )}
          <button type="button" onClick={next} className="rounded-full bg-gold text-navy-950 px-6 py-2.5 font-display font-bold text-sm hover:bg-gold-hi">
            {step < STEPS.length - 1 ? "Avanti →" : "Fatto, vai a Oggi"}
          </button>
        </div>
      </div>
    </div>
  );
}
