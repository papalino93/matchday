"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { api, checkTelegram, pendingTelegram, refreshAccount, resetAccount, savePendingTelegram, useAccount, type AccountUser, type Features } from "@/lib/account";
import { usePrefs } from "@/lib/store";
import { Toggle } from "@/components/pref-controls";
import { Skeleton } from "@/components/ui";


const MESSAGES: Record<string, { tone: "ok" | "err"; text: string }> = {
  "ok=welcome": { tone: "ok", text: "Benvenuto! Il tuo account è pronto e le preferenze di questo dispositivo sono già salvate." },
  "ok=login": { tone: "ok", text: "Bentornato! Preferenze sincronizzate." },
  "ok=email": { tone: "ok", text: "Accesso effettuato. Preferenze sincronizzate." },
  "ok=email-linked": { tone: "ok", text: "Email collegata: ora puoi entrare anche con il codice via email." },
  "ok=telegram-linked": { tone: "ok", text: "Telegram collegato: ora puoi ricevere i promemoria nella chat del bot." },
  "err=telegram": { tone: "err", text: "Accesso con Telegram non riuscito o scaduto. Riprova." },
  "err=telegram-linked": { tone: "err", text: "Questo Telegram è già collegato a un altro account matchday. Esci e accedi con Telegram per usare quell'account." },
};

function Section({ title, intro, children, id }: { title: string; intro?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={`${id}-t`} className="rounded-[var(--radius-card)] border border-line bg-navy-900/60 p-5 sm:p-7">
      <h2 id={`${id}-t`} className="text-xl sm:text-2xl font-black">{title}</h2>
      {intro && <p className="text-sm text-muted mt-1.5 max-w-2xl leading-relaxed">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Banner({ tone, children }: { tone: "ok" | "err" | "info"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "border-brunswick bg-brunswick/40 text-mint"
      : tone === "err"
        ? "border-claret bg-claret/30 text-danger"
        : "border-line bg-fg/[0.04] text-ink-soft";
  return (
    <p role={tone === "err" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${cls}`}>
      {children}
    </p>
  );
}

const btn = "inline-flex items-center justify-center gap-2 rounded-full font-display font-bold text-sm px-5 py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const btnPrimary = `${btn} bg-gold text-deep hover:bg-gold-hi`;
const btnGhost = `${btn} border border-line hover:border-line-strong text-fg`;

/* ---------- Telegram ---------- */
function TelegramIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M21.94 4.66 18.9 19.01c-.23 1.01-.83 1.26-1.68.79l-4.63-3.41-2.23 2.15c-.25.25-.46.46-.94.46l.33-4.71 8.58-7.75c.37-.33-.08-.52-.58-.19L7.14 13.03 2.58 11.6c-.99-.31-1.01-.99.21-1.47L20.6 3.3c.83-.31 1.55.19 1.34 1.36Z" />
    </svg>
  );
}

/**
 * "Accedi con Telegram" tramite il bot: apre t.me/matchday_it_bot?start=<codice>, l'utente preme Avvia
 * e questa pagina se ne accorge da sola (controllo ogni 2 secondi). Nessun numero di telefono, nessun SMS.
 */
function TelegramButton({ label = "Accedi con Telegram" }: { botId?: string | null; label?: string }) {
  const router = useRouter();
  // se un accesso era già partito (e iOS ha chiuso l'app nel frattempo) riparte da lì
  const [resumed] = useState(() => pendingTelegram());
  const [link, setLink] = useState<{ token: string; url: string } | null>(resumed);
  const [state, setState] = useState<"idle" | "waiting" | "error" | "elsewhere">(resumed ? "waiting" : "idle");
  const [reload, setReload] = useState(0);
  // se il link non si riesce a preparare il pulsante non deve restare grigio senza spiegazioni
  const [loadError, setLoadError] = useState<"busy" | "down" | null>(null);

  // prepara il link appena il pulsante è visibile (così il tocco apre Telegram subito)
  useEffect(() => {
    if (resumed && reload === 0) return;
    let alive = true;
    const load = () =>
      api<{ token?: string; url?: string }>("/api/auth/telegram-bot", "POST", {}).then((r) => {
        if (!alive) return;
        if (r.ok && r.data.token && r.data.url) {
          setLink({ token: r.data.token, url: r.data.url });
          setLoadError(null);
        } else setLoadError(r.status === 429 ? "busy" : "down");
      });
    load();
    const t = setInterval(load, 9 * 60000); // il codice dura 10 minuti
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [resumed, reload]);

  useEffect(() => {
    if (state !== "waiting" || !link) return;
    let stop = false;
    const check = async () => {
      if (stop) return;
      const r = await checkTelegram(link.token);
      if (stop) return;
      if (r.status === "ok") {
        stop = true;
        router.replace(`/account?ok=${r.result ?? "login"}`);
      } else if (r.status === "expired") {
        stop = true;
        setState("error");
        setReload((n) => n + 1);
      } else if (r.status === "linked_elsewhere") {
        stop = true;
        setState("elsewhere");
        setReload((n) => n + 1);
      }
    };
    check();
    const t = setInterval(check, 2000);
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [state, link, router]);

  if (state === "waiting")
    return (
      <div className="rounded-2xl border border-[#2AABEE]/40 bg-[#2AABEE]/10 p-4 space-y-3" role="status">
        <p className="font-semibold">📲 Ora su Telegram tocca <b>Avvia</b> (o <b>Start</b>) nella chat con @matchday_it_bot.</p>
        <p className="text-sm text-muted">Poi torna qui: la pagina si aggiorna da sola. <span className="inline-block size-2 rounded-full bg-[#2AABEE] animate-pulse align-middle" /></p>
        <div className="flex flex-wrap gap-2">
          {link && <a href={link.url} target="_blank" rel="noopener noreferrer" className={btnGhost}>Apri di nuovo Telegram</a>}
          <button type="button" className={btnGhost} onClick={() => { savePendingTelegram(null); setState("idle"); setReload((n) => n + 1); }}>Annulla</button>
        </div>
      </div>
    );
  return (
    <div className="space-y-2">
      <a
        href={link?.url ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!link}
        onClick={(e) => {
          if (!link) {
            e.preventDefault();
            return;
          }
          savePendingTelegram({ ...link, exp: Date.now() + 9 * 60000 });
          setState("waiting");
        }}
        className={`inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-[#1679B8] hover:bg-[#1a6ea6] text-white font-display font-bold text-[15px] px-6 py-3.5 shadow-[0_8px_24px_-10px_rgba(42,171,238,.8)] transition-colors ${link ? "" : "opacity-60"}`}
      >
        <TelegramIcon />
        {label}
      </a>
      {!link && loadError && (
        <p role="alert" className="text-sm text-muted">
          {loadError === "busy"
            ? "Troppi tentativi da questa rete: riprova tra qualche minuto, oppure entra con il codice via email."
            : "Telegram non risponde in questo momento: riprova tra poco, oppure entra con il codice via email."}{" "}
          <button type="button" className="underline font-semibold text-fg" onClick={() => setReload((n) => n + 1)}>Riprova</button>
        </p>
      )}
      {state === "error" && <p role="alert" className="text-sm text-danger">Il collegamento è scaduto: tocca di nuovo il pulsante.</p>}
      {state === "elsewhere" && <p role="alert" className="text-sm text-danger">Questo Telegram è già collegato a un altro account matchday.</p>}
    </div>
  );
}

/* ---------- Email ---------- */
const EMAIL_KEY = "matchday:email-login";
type PendingEmail = { email: string; poll: string; exp: number };
function loadPending(): PendingEmail | null {
  try {
    const p = JSON.parse(localStorage.getItem(EMAIL_KEY) ?? "null") as PendingEmail | null;
    return p && p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

/**
 * Accesso con codice di 6 cifre via email. Niente link: su iPhone le email si aprono in Safari,
 * non nell'app installata. La richiesta resta salvata, così se iOS chiude l'app mentre leggi
 * l'email, al ritorno trovi ancora la casella del codice.
 */
function EmailForm({ cta = "Inviami il codice", onDone }: { cta?: string; onDone?: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState<PendingEmail | null>(() => loadPending());
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "checking" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function send(e?: React.FormEvent, to = email) {
    e?.preventDefault();
    setState("sending");
    setMsg("");
    const r = await api<{ error?: string; poll?: string }>("/api/auth/email", "POST", { email: to });
    if (r.ok && r.data.poll) {
      const p = { email: to, poll: r.data.poll, exp: Date.now() + 15 * 60000 };
      localStorage.setItem(EMAIL_KEY, JSON.stringify(p));
      setPending(p);
      setCode("");
      setState("idle");
      return;
    }
    setState("error");
    const err = r.data.error;
    setMsg(
      err === "invalid_email"
        ? "Controlla l'indirizzo email."
        : err === "too_many"
          ? "Troppe richieste: riprova tra un po'."
          : err === "email_unavailable"
            ? "L'accesso via email non è ancora attivo. Usa Telegram oppure riprova più tardi."
            : err === "already_has_email"
              ? "Il tuo account ha già un'altra email collegata."
              : "Invio non riuscito. Riprova tra qualche minuto.",
    );
  }

  async function check(value: string) {
    if (!pending || value.length !== 6 || state === "checking") return;
    setState("checking");
    setMsg("");
    const r = await api<{ error?: string; left?: number; created?: boolean; linked?: boolean }>("/api/auth/verify", "POST", { poll: pending.poll, code: value });
    if (r.ok) {
      localStorage.removeItem(EMAIL_KEY);
      await refreshAccount();
      onDone?.();
      router.replace(`/account?ok=${r.data.linked ? "email-linked" : r.data.created ? "welcome" : "email"}`);
      return;
    }
    setState("error");
    setCode("");
    const err = r.data.error;
    if (err === "expired") {
      localStorage.removeItem(EMAIL_KEY);
      setPending(null);
      setMsg("Il codice è scaduto o hai fatto troppi tentativi: chiedine uno nuovo.");
    } else if (err === "email_linked") setMsg("Questa email è già collegata a un altro account matchday.");
    else if (err === "too_many") setMsg("Troppi tentativi: riprova tra un po'.");
    else setMsg(r.data.left ? `Codice non corretto: ${r.data.left === 1 ? "ti resta 1 tentativo" : `ti restano ${r.data.left} tentativi`}.` : "Codice non corretto.");
  }

  if (pending)
    return (
      <div className="space-y-3">
        <p className="text-sm">
          📬 Ti abbiamo scritto a <b>{pending.email}</b>. Scrivi qui il <b>codice di 6 cifre</b> che trovi nell&apos;email (vale 15 minuti). Non la trovi? Guarda nello spam o in Promozioni.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); check(code); }} className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="login-code" className="sr-only">Codice di 6 cifre</label>
          <input
            id="login-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={7}
            autoFocus
            value={code}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(v);
              if (v.length === 6) check(v);
            }}
            placeholder="123456"
            aria-describedby={msg ? "login-code-err" : undefined}
            className="w-full sm:w-48 rounded-full border border-line bg-navy-950 px-5 py-3 text-center text-2xl tracking-[0.35em] font-display font-bold tabular-nums placeholder:text-fg/20 placeholder:tracking-[0.35em] focus:border-gold outline-none"
          />
          <button type="submit" className={btnPrimary} disabled={code.length !== 6 || state === "checking"}>
            {state === "checking" ? "Verifica…" : "Entra"}
          </button>
        </form>
        {msg && <p id="login-code-err" role="alert" className="text-sm text-danger">{msg}</p>}
        <p className="text-xs text-muted flex flex-wrap gap-x-4 gap-y-1">
          <button type="button" className="underline hover:text-fg" disabled={state === "sending"} onClick={() => send(undefined, pending.email)}>
            {state === "sending" ? "Invio…" : "Rimanda il codice"}
          </button>
          <button type="button" className="underline hover:text-fg" onClick={() => { localStorage.removeItem(EMAIL_KEY); setPending(null); setMsg(""); setState("idle"); }}>
            Cambia indirizzo
          </button>
        </p>
      </div>
    );
  return (
    <form onSubmit={send} className="flex flex-col sm:flex-row gap-2.5">
      <label htmlFor="login-email" className="sr-only">Indirizzo email</label>
      <input
        id="login-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="nome@esempio.it"
        className="flex-1 min-w-0 rounded-full border border-line bg-navy-950 px-5 py-3 placeholder:text-muted focus:border-gold outline-none"
      />
      <button type="submit" className={btnPrimary} disabled={state === "sending"}>
        {state === "sending" ? "Invio…" : cta}
      </button>
      {state === "error" && msg && <p role="alert" className="text-sm text-danger sm:basis-full">{msg}</p>}
    </form>
  );
}

/* ---------- Push ---------- */
function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function usePushSupport() {
  const [info] = useState(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    return { ios, standalone, supported };
  });
  return info;
}

/** Prova su un solo canale; dopo l'invio resta bloccato un minuto (niente raffiche di notifiche). */
function TestButton({ channel }: { channel: "telegram" | "push" }) {
  const [state, setState] = useState<"" | "sending" | "done" | "wait" | "error">("");
  async function send() {
    if (state === "sending" || state === "done") return;
    setState("sending");
    let endpoint: string | undefined;
    if (channel === "push") {
      const reg = await navigator.serviceWorker.ready;
      endpoint = (await reg.pushManager.getSubscription())?.endpoint;
    }
    const r = await api<{ ok?: boolean; error?: string }>("/api/push/test", "POST", { channel, endpoint });
    const next = r.ok && r.data.ok ? "done" : r.status === 429 ? "wait" : "error";
    setState(next);
    setTimeout(() => setState(""), next === "done" ? 60000 : 8000);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" className={btnGhost} onClick={send} disabled={state === "sending" || state === "done"}>
        {state === "sending" ? "Invio…" : state === "done" ? "✓ Inviata" : "Prova"}
      </button>
      <span role="status" className="text-xs text-muted">
        {state === "done" ? (channel === "telegram" ? "Controlla la chat del bot." : "Dovrebbe arrivare tra pochi secondi.")
          : state === "wait" ? "Hai appena fatto una prova: riprova tra un minuto."
          : state === "error" ? "Non riuscita, riprova tra poco." : ""}
      </span>
    </span>
  );
}

function PushControl({ features, onChange }: { features: Features; onChange: () => void }) {
  const { ios, standalone, supported } = usePushSupport();
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setOn(Boolean(s)), () => setOn(false));
  }, [supported]);

  if (!features.pushKey) return <p className="text-sm text-muted">Le notifiche push saranno disponibili a breve.</p>;
  if (ios && !standalone)
    return (
      <Banner tone="info">
        📱 Su iPhone e iPad le notifiche funzionano solo dall&apos;app installata: in Safari o in Chrome tocca <b>Condividi</b> → <b>Aggiungi alla schermata Home</b>, poi apri matchday dall&apos;icona, accedi e torna qui. Intanto puoi usare Telegram, che funziona ovunque.
      </Banner>
    );
  if (!supported) return <p className="text-sm text-muted">Questo browser non supporta le notifiche push. Usa Telegram per ricevere i promemoria.</p>;

  async function enable() {
    setBusy(true);
    setErr("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setErr("Permesso negato: abilita le notifiche per matchday nelle impostazioni del browser.");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(features.pushKey!) }));
      const r = await api("/api/push", "POST", sub.toJSON());
      if (!r.ok) throw new Error();
      setOn(true);
      onChange();
    } catch {
      setErr("Attivazione non riuscita. Riprova.");
    } finally {
      setBusy(false);
    }
  }
  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await api("/api/push", "DELETE", { endpoint: sub.endpoint });
      await sub.unsubscribe().catch(() => {});
    }
    setOn(false);
    setBusy(false);
    onChange();
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      {on ? (
        <>
          <span className="text-sm font-semibold text-mint">✓ Attive su questo dispositivo</span>
          <TestButton channel="push" />
          <button type="button" className="text-sm text-muted underline hover:text-fg" onClick={disable} disabled={busy}>Disattiva qui</button>
        </>
      ) : (
        <button type="button" className={btnPrimary} onClick={enable} disabled={busy || on === null}>
          🔔 Attiva le notifiche su questo dispositivo
        </button>
      )}
      {err && <p role="alert" className="text-sm text-danger basis-full">{err}</p>}
    </div>
  );
}

/* ---------- Vista ---------- */
function Avatar({ user }: { user: AccountUser }) {
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase();
  if (user.telegram?.photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.telegram.photo} alt="" className="size-16 rounded-full object-cover border border-line" />;
  return <span className="size-16 rounded-full grid place-items-center bg-claret text-white font-display font-black text-2xl">{initial}</span>;
}

function LoggedOut({ features }: { features: Features }) {
  return (
    <div className="space-y-5">
      <ul className="grid sm:grid-cols-3 gap-2 sm:gap-3">
        {[
          ["🔄", "Ovunque", "Le tue preferenze su telefono, tablet e PC."],
          ["⏰", "Promemoria", "Un avviso su Telegram o sul telefono prima che inizi."],
          ["🔒", "Senza password", "Entri con Telegram o con un codice via email."],
        ].map(([i, t, d]) => (
          <li key={t} className="flex sm:block items-center gap-3 rounded-2xl border border-line bg-fg/[0.03] px-4 py-3 sm:p-4">
            <span className="text-xl sm:text-2xl" aria-hidden>{i}</span>
            <span className="block min-w-0">
              <span className="block font-display font-bold sm:mt-2">{t}</span>
              <span className="block text-sm text-muted sm:mt-0.5">{d}</span>
            </span>
          </li>
        ))}
      </ul>
      <Section id="tg" title="Accedi con Telegram" intro="Si apre Telegram, tocchi «Avvia» e sei dentro: niente password né codici. I promemoria arriveranno nella chat con @matchday_it_bot.">
        <TelegramButton botId={features.telegramBotId} />
      </Section>
      <Section id="mail" title="Oppure con la tua email" intro="Ti mandiamo un codice di 6 cifre: lo scrivi qui e sei dentro. Funziona anche nell'app installata sulla schermata Home. Nessuna password da ricordare.">
        <EmailForm />
      </Section>
      <p className="text-sm text-muted">
        Anche senza account matchday funziona: le preferenze restano salvate su questo dispositivo. Leggi l&apos;
        <Link href="/privacy" className="underline">informativa privacy</Link>.
      </p>
    </div>
  );
}

function LoggedIn({ user, features, syncedAt }: { user: AccountUser; features: Features; syncedAt: number | null }) {
  const router = useRouter();
  const [prefs, update] = usePrefs();
  const [linkingEmail, setLinkingEmail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  async function setTgNotify(v: boolean) {
    await api("/api/me", "PATCH", { telegramNotify: v });
    refreshAccount();
  }
  async function logout() {
    await api("/api/auth/logout", "POST", {});
    resetAccount();
    await refreshAccount();
    router.replace("/account");
  }
  async function del() {
    await api("/api/me", "DELETE", {});
    resetAccount();
    await refreshAccount();
    router.replace("/account");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="text-2xl font-black truncate">{user.name || "Il tuo account"}</p>
          <p className="text-sm text-muted truncate">
            {[user.telegram && `Telegram${user.telegram.username ? ` @${user.telegram.username}` : ""}`, user.email].filter(Boolean).join(" · ")}
          </p>
          <p className="text-xs text-mint mt-1">
            ● Preferenze sincronizzate{syncedAt ? ` alle ${new Date(syncedAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })}` : ""}
          </p>
        </div>
      </div>

      <Section id="notifiche" title="Promemoria" intro="Ti avvisiamo prima degli eventi con la campanella 🔔 attiva e di quelli delle tue squadre e dei tuoi atleti preferiti.">
        <div className="divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <label htmlFor="lead" className="font-semibold">Avvisami</label>
            <select
              id="lead"
              value={prefs.reminderMinutes}
              onChange={(e) => update((p) => ({ ...p, reminderMinutes: Number(e.target.value) }))}
              className="rounded-full border border-line bg-navy-950 px-4 py-2.5 focus:border-gold outline-none"
            >
              {[5, 10, 15, 30, 60, 120].map((m) => (
                <option key={m} value={m}>{m < 60 ? `${m} minuti prima` : m === 60 ? "1 ora prima" : "2 ore prima"}</option>
              ))}
            </select>
          </div>
          <div className="py-4">
            <Toggle id="live-alerts" checked={prefs.liveAlerts !== false} onChange={(v) => update((p) => ({ ...p, liveAlerts: v }))}
              label="⚡ Aggiornamenti in diretta" hint="Sci alpino e scherma, per le gare di cui ricevi il promemoria: fine della 1ª manche, «tra poco tocca a…» per gli italiani in lotta e per i tuoi atleti, risultato finale, turni del tabellone. Con il link ai tempi ufficiali." />
          </div>
          <div className="py-4">
            <p className="font-semibold mb-1">Telegram</p>
            {user.telegram ? (
              <>
                <Toggle id="tg-notify" checked={user.telegramNotify} onChange={setTgNotify} label="Messaggi da @matchday_it_bot" hint="Arrivano nella chat del bot, su tutti i tuoi dispositivi." />
                {user.telegramNotify && <TestButton channel="telegram" />}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted">Collega Telegram per ricevere i promemoria in chat.</p>
                <TelegramButton botId={features.telegramBotId} label="Collega Telegram" />
              </div>
            )}
          </div>
          <div className="py-4">
            <p className="font-semibold mb-2">Notifiche sul dispositivo</p>
            <PushControl features={features} onChange={refreshAccount} />
            {user.pushDevices > 0 && <p className="text-xs text-muted mt-2">Dispositivi attivi: {user.pushDevices}</p>}
          </div>
          {user.telegram && user.telegramNotify && user.pushDevices > 0 && (
            <p className="pt-4 text-xs text-muted">
              Hai attivi sia Telegram sia le notifiche: ogni promemoria arriva su entrambi. Se ne basta uno, spegni l&apos;altro.
            </p>
          )}
        </div>
      </Section>

      <Section id="accesso" title="Modi per entrare" intro="Collegali entrambi: se perdi l'accesso a uno, entri con l'altro.">
        <ul className="divide-y divide-line">
          <li className="py-3 flex flex-wrap items-center justify-between gap-3">
            <span><b>Telegram</b> <span className="text-muted text-sm">{user.telegram ? `collegato${user.telegram.username ? ` · @${user.telegram.username}` : ""}` : "non collegato"}</span></span>
            {!user.telegram && <div className="w-full sm:w-auto"><TelegramButton botId={features.telegramBotId} label="Collega Telegram" /></div>}
          </li>
          <li className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span><b>Email</b> <span className="text-muted text-sm">{user.email ?? "non collegata"}</span></span>
              {!user.email && !linkingEmail && <button type="button" className={btnGhost} onClick={() => setLinkingEmail(true)}>Collega email</button>}
            </div>
            {!user.email && linkingEmail && <div className="mt-3"><EmailForm cta="Inviami il codice" /></div>}
          </li>
        </ul>
      </Section>

      <Section id="esci" title="Sessione e dati">
        <div className="flex flex-wrap gap-3">
          <button type="button" className={btnGhost} onClick={logout}>Esci da questo dispositivo</button>
          <Link href="/preferenze#dati" className={btnGhost}>Esporta le preferenze</Link>
          {!confirmDelete && <button type="button" className={`${btnGhost} text-danger`} onClick={() => setConfirmDelete(true)}>Elimina account</button>}
        </div>
        {confirmDelete && (
          <div className="mt-4 rounded-2xl border border-claret bg-claret/15 p-4 space-y-3">
            <p className="text-sm">Eliminiamo l&apos;account, le preferenze salvate e i dispositivi collegati. Su questo dispositivo le preferenze restano. Per confermare scrivi <b>ELIMINA</b>.</p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="del" className="sr-only">Scrivi ELIMINA per confermare</label>
              <input id="del" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} autoComplete="off"
                className="flex-1 min-w-0 rounded-full border border-line bg-navy-950 px-5 py-3 focus:border-gold outline-none" />
              <button type="button" className={`${btn} bg-claret text-white`} disabled={deleteText.trim().toUpperCase() !== "ELIMINA"} onClick={del}>Elimina per sempre</button>
              <button type="button" className={btnGhost} onClick={() => setConfirmDelete(false)}>Annulla</button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}

export function AccountView() {
  use(browser("L'account si gestisce nel browser."));
  const { status, user, features, syncedAt } = useAccount();
  const params = useSearchParams();
  const key = ["ok", "err"].map((k) => (params.get(k) ? `${k}=${params.get(k)}` : "")).find(Boolean) ?? "";
  const msg = MESSAGES[key];

  return (
    <div className="pt-6 sm:pt-10 max-w-3xl mx-auto space-y-5">
      <header>
        <p className="tag text-gold-tx">Account</p>
        <h1 className="text-3xl sm:text-4xl font-black mt-1">{user ? "Il tuo matchday" : "Porta matchday ovunque"}</h1>
        {!user && status !== "loading" && <p className="text-muted mt-2 max-w-xl">Crea un account gratuito in pochi secondi: preferenze sincronizzate e promemoria prima di ogni evento che ti interessa.</p>}
      </header>
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
      {status === "loading" ? (
        <div className="space-y-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      ) : status === "offline" ? (
        <Banner tone="err">Non riesco a raggiungere il server. Controlla la connessione e riprova.</Banner>
      ) : user ? (
        <LoggedIn user={user} features={features} syncedAt={syncedAt} />
      ) : (
        <LoggedOut features={features} />
      )}
    </div>
  );
}
