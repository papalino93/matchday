"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { usePrefs, setPrefs } from "@/lib/store";
import { defaultPrefs, encodePrefs, type Prefs } from "@/lib/prefs";
import { FavoritesPicker, SportList, Toggle } from "@/components/pref-controls";
import { ThemeSwitch } from "@/components/theme-switch";

function Card({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-[calc(6rem+env(safe-area-inset-top))] rounded-[var(--radius-card)] border border-line bg-navy-900/60 p-5 sm:p-7">
      <h2 id={`${id}-t`} className="text-xl sm:text-2xl font-black">{title}</h2>
      {intro && <p className="text-sm text-muted mt-1.5 mb-4 max-w-2xl leading-relaxed">{intro}</p>}
      <div className={intro ? "" : "mt-4"}>{children}</div>
    </section>
  );
}

export function CalendarFeed({ prefs }: { prefs: Prefs }) {
  const [copied, setCopied] = useState(false);
  const https = `${window.location.origin}/api/calendario?p=${encodePrefs(prefs)}`;
  const webcal = https.replace(/^https?:/, "webcal:");
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  const opt = "flex items-start gap-3 rounded-2xl border border-line-strong px-4 py-3.5 text-left hover:bg-fg/5 transition-colors";
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <a href={webcal} className={opt}>
          <span aria-hidden className="text-xl leading-none mt-0.5">📱</span>
          <span>
            <span className="block font-display font-bold">iPhone, iPad e Mac</span>
            <span className="block text-xs text-muted mt-0.5 leading-snug">Si apre Calendario: conferma con «Iscriviti». Va bene anche per Outlook sul computer.</span>
          </span>
        </a>
        <a href={google} target="_blank" rel="noopener noreferrer" className={opt}>
          <span aria-hidden className="text-xl leading-none mt-0.5">📅</span>
          <span>
            <span className="block font-display font-bold">Google Calendar</span>
            <span className="block text-xs text-muted mt-0.5 leading-snug">Si apre Google Calendar: conferma con «Aggiungi». Va bene per Android.</span>
          </span>
        </a>
        <button type="button" className={opt}
          onClick={async () => { await navigator.clipboard.writeText(https); setCopied(true); setTimeout(() => setCopied(false), 2500); }}>
          <span aria-hidden className="text-xl leading-none mt-0.5">{copied ? "✓" : "🔗"}</span>
          <span>
            <span className="block font-display font-bold" role="status">{copied ? "Link copiato" : "Altro calendario"}</span>
            <span className="block text-xs text-muted mt-0.5 leading-snug">Copia il link e incollalo dove il calendario chiede «Aggiungi da URL».</span>
          </span>
        </button>
      </div>
      <ul className="text-sm text-muted leading-relaxed space-y-1.5 list-disc pl-5 marker:text-line-strong">
        <li>Ci trovi i tuoi eventi dei prossimi 30 giorni, con un avviso {reminderText(prefs.reminderMinutes)} prima per i preferiti e per quelli con la campanella.</li>
        <li>Nuovi eventi e cambi di orario arrivano da soli, in qualche ora (con Google anche un giorno).</li>
        <li>Se cambi le preferenze, il calendario non se ne accorge: rifai questo passaggio ed elimina quello vecchio, altrimenti vedi gli eventi due volte.</li>
      </ul>
    </div>
  );
}

function reminderText(m: number): string {
  return m < 60 ? `${m} minuti` : m === 60 ? "un'ora" : `${m / 60} ore`;
}

function DataTools() {
  const [prefs] = usePrefs();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const exportPrefs = () => {
    const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "matchday-preferenze.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importPrefs = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Partial<Prefs>;
      if (typeof data !== "object" || !data || data.version !== 1) throw new Error();
      setPrefs({ ...defaultPrefs(), ...data, onboarded: true });
      setMsg("✓ Preferenze importate.");
    } catch {
      setMsg("File non valido: usa un file esportato da matchday.");
    }
  };
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <button type="button" onClick={exportPrefs} className="rounded-full border border-line-strong px-4 py-2 text-sm font-semibold hover:bg-fg/5">⬇️ Esporta</button>
      <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-line-strong px-4 py-2 text-sm font-semibold hover:bg-fg/5">⬆️ Importa</button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && importPrefs(e.target.files[0])} />
      <button type="button" onClick={() => { if (confirm("Ripristinare tutte le preferenze? Perderai preferiti e promemoria salvati su questo dispositivo.")) { setPrefs(defaultPrefs()); setMsg("Preferenze ripristinate."); } }}
        className="rounded-full border border-claret-hi/50 text-rose-soft px-4 py-2 text-sm font-semibold hover:bg-claret-hi/10">
        Ripristina tutto
      </button>
      {msg && <p role="status" className="text-sm text-muted w-full">{msg}</p>}
    </div>
  );
}

const SECTIONS = [
  ["preferiti", "Preferiti"],
  ["sport", "Sport"],
  ["opzioni", "Opzioni"],
  ["calendario", "Calendario"],
  ["dati", "I tuoi dati"],
] as const;

export function PrefsView() {
  use(browser("Le preferenze sono salvate nel browser."));
  const [prefs, update] = usePrefs();
  const [q, setQ] = useState("");
  const [hash] = useState(() => window.location.hash.replace("#", ""));
  const openId = hash.startsWith("sport-") ? hash.slice(6) : undefined;

  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }), 50);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <div className="pt-6">
      <p className="tag text-gold-tx">Preferenze</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-1">La tua matchday</h1>
      <p className="text-muted mt-2 max-w-2xl">
        Tutto si salva da solo su questo dispositivo.{" "}
        <Link href="/account" className="underline hover:text-fg">Accedi</Link> per ritrovarle su telefono, tablet e PC e
        ricevere i promemoria.
      </p>

      <ol className="mt-5 grid sm:grid-cols-3 gap-2 text-[13px] leading-snug">
        <li className="rounded-2xl border border-line bg-fg/[0.03] p-3.5">
          <b className="block font-display text-fg mb-0.5">♥ Segui chi ti piace</b>
          <span className="text-muted">Squadre, atleti e competizioni preferiti: i loro eventi li vedi sempre.</span>
        </li>
        <li className="rounded-2xl border border-line bg-fg/[0.03] p-3.5">
          <b className="block font-display text-fg mb-0.5">📶 Quanto di ogni sport</b>
          <span className="text-muted"><b className="text-fg">Sempre</b> tutto, solo i <b className="text-fg">Grandi eventi</b>, oppure <b className="text-fg">Mai</b> per non vederlo.</span>
        </li>
        <li className="rounded-2xl border border-line bg-fg/[0.03] p-3.5">
          <b className="block font-display text-fg mb-0.5">🙈 Togli quello che non vuoi</b>
          <span className="text-muted">Nascondi una competizione da qui (apri lo sport) o direttamente dalla pagina di un evento.</span>
        </li>
      </ol>

      <nav aria-label="Sezioni" className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 mt-4 bg-navy-950/85 backdrop-blur flex gap-2 overflow-x-auto scrollbar-none">
        {SECTIONS.map(([id, l]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold text-muted hover:text-fg">{l}</a>
        ))}
      </nav>

      <div className="space-y-6 mt-4">
        <Card id="preferiti" title="Squadre, atleti e competizioni" intro="I loro eventi compaiono sempre, qualunque sia il livello scelto per lo sport. Negli sport individuali uomini e donne ci sono sempre, alla pari. Due cose invece entrano solo se le aggiungi qui: i club femminili di calcio e basket (es. Fiorentina Femminile, Serie A Women) e le giovanili (es. Fiorentina Primavera).">
          <FavoritesPicker />
          <div className="mt-4 rounded-2xl border border-line bg-fg/[0.03] p-4 text-sm leading-relaxed">
            <p className="font-display font-bold">Cosa succede quando aggiungi una squadra o un atleta</p>
            <ul className="mt-2 space-y-1.5 text-ink-soft">
              <li>♥ Le sue partite e gare entrano sempre nei tuoi eventi, in <b>Oggi</b> e in <b>Agenda</b>, segnate con il cuore.</li>
              <li>⭐ Nella pagina <Link href="/seguiti" className="font-semibold text-gold-tx underline underline-offset-2">Seguiti</Link> trovi la sua scheda: la prossima gara, contro chi, a che ora, su che canale, e tutto il calendario.</li>
              <li>🔔 Se hai <Link href="/account" className="font-semibold text-gold-tx underline underline-offset-2">attivato Telegram o le notifiche</Link>, ti avvisiamo prima di ogni sua gara, con l&apos;anticipo che scegli qui sotto.</li>
              <li>🏃 Negli sport individuali una gara è sua quando è tra gli iscritti. Finché gli iscritti non escono, ti mostriamo comunque le gare della sua disciplina che di solito fa (per Battocletti: Europei di cross, Mondiali ed Europei di atletica), solo del suo sesso; in Seguiti sono segnate come «probabili».</li>
            </ul>
          </div>
          <div className="mt-4 border-t border-line">
            <Toggle id="italy" checked={prefs.italyNational} onChange={(v) => update((p) => ({ ...p, italyNational: v }))}
              label="🇮🇹 Segui tutte le nazionali italiane" hint="Partite e gare delle nazionali in ogni sport, maschili e femminili." />
            {prefs.italyNational && (
              <Toggle id="italy-youth" checked={prefs.italyYouth} onChange={(v) => update((p) => ({ ...p, italyYouth: v }))}
                label="Anche le giovanili" hint="Under 21, Under 19, Under 17 e juniores. Anche se è spento, una finale importante con l'Italia compare tra i momenti caldi." />
            )}
            <Toggle id="hot" checked={prefs.hotMoments !== false} onChange={(v) => update((p) => ({ ...p, hotMoments: v }))}
              label="🔥 Momenti caldi per l'Italia" hint="Quando un italiano si gioca qualcosa di grosso (una finale, la maglia di leader, un titolo) l'evento compare tra i tuoi, anche se quello sport lo segui solo per i grandi eventi. Gli sport su «Mai» restano nascosti." />
            <Toggle id="laqual" checked={prefs.laQualifiers} onChange={(v) => update((p) => ({ ...p, laQualifiers: v }))}
              label="🎟️ Qualificazioni per LA 2028" hint="Le gare che assegnano i posti per le Olimpiadi di Los Angeles, in tutti gli sport olimpici, anche quelli che di solito non segui." />
          </div>
        </Card>

        <Card id="sport" title="Sport" intro={<>Per ogni sport scegli <b className="text-fg">Sempre</b>, <b className="text-fg">Grandi eventi</b> o <b className="text-fg">Mai</b>. Gli eventi hanno tre livelli: <b className="text-fg">🏆 Mondiali, Europei, Olimpiadi</b> · <b className="text-fg">⭐ Grandi eventi</b> dello sport (Super Bowl, Sei Nazioni, Slam, grandi giri, Champions, Gran Premi) · la <b className="text-fg">stagione regolare</b> (campionati e coppe). «Grandi eventi» mostra i primi due. Apri uno sport per decidere competizione per competizione.</>}>
          <label htmlFor="sport-q" className="sr-only">Cerca uno sport</label>
          <input id="sport-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca uno sport…"
            className="w-full sm:max-w-xs rounded-xl border border-line bg-navy-900 px-4 py-2.5 mb-5 placeholder:text-muted focus:border-gold outline-none" />
          <SportList query={q} openId={openId} />
        </Card>

        <Card id="opzioni" title="Opzioni">
          <div className="divide-y divide-line">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span>
                <span className="font-semibold block">Tema</span>
                <span className="text-sm text-muted">Automatico: scuro se il telefono è in modalità scura e di sera, chiaro di giorno.</span>
              </span>
              <ThemeSwitch withLabels />
            </div>
            <Toggle id="weekend" checked={prefs.weekendAll} onChange={(v) => update((p) => ({ ...p, weekendAll: v }))}
              label="Nel weekend mostra tutti gli sport" hint="Sabato e domenica la sezione «tutto il resto» è già aperta; i tuoi eventi restano in evidenza." />
            <Toggle id="spoiler" checked={prefs.noSpoiler} onChange={(v) => update((p) => ({ ...p, noSpoiler: v }))}
              label="Modalità no-spoiler" hint="Risultati e racconto delle gare finite restano coperti finché non tocchi «👁 Risultato»: comodo se guardi in differita." />
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <label htmlFor="rem-min" className="font-semibold">Promemoria: quanto prima?</label>
              <select id="rem-min" value={prefs.reminderMinutes} onChange={(e) => update((p) => ({ ...p, reminderMinutes: Number(e.target.value) }))}
                className="rounded-xl border border-line bg-navy-900 px-3 py-2 text-sm">
                {[5, 10, 15, 30, 60, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minuti` : `${m / 60} ${m === 60 ? "ora" : "ore"}`} prima</option>)}
              </select>
            </div>
          </div>
        </Card>

        <Card id="calendario" title="Eventi nel calendario del telefono" intro="Fai comparire i tuoi eventi nel calendario che usi già, accanto ai tuoi impegni, con un avviso prima dell'inizio anche ad app chiusa. È gratis: scegli il tuo calendario.">
          <CalendarFeed prefs={prefs} />
        </Card>

        <Card id="dati" title="I tuoi dati" intro="Esporta le preferenze in un file per conservarle o spostarle su un altro dispositivo.">
          <DataTools />
        </Card>
      </div>
    </div>
  );
}
