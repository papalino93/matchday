"use client";

import { useCallback, useSyncExternalStore } from "react";
import { defaultPrefs, fixRenamedIds, type Prefs } from "./prefs";

const KEY = "matchday:prefs:v1";
const TS_KEY = "matchday:prefs:ts";
type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Prefs | null = null;
const SERVER_PREFS = defaultPrefs();

function read(): Prefs {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? fixRenamedIds({ ...defaultPrefs(), ...(JSON.parse(raw) as Partial<Prefs>) }) : defaultPrefs();
  } catch {
    cache = defaultPrefs();
  }
  return cache;
}

/** Hook opzionale per sincronizzare le preferenze con l'account (Fase 3). */
let onChange: ((p: Prefs) => void) | null = null;
export function setPrefsSync(fn: ((p: Prefs) => void) | null) {
  onChange = fn;
}

export function getPrefs(): Prefs {
  return typeof window === "undefined" ? SERVER_PREFS : read();
}

/** Momento dell'ultima modifica locale (per la sincronizzazione con l'account). */
export function prefsUpdatedAt(): number {
  try {
    return Number(localStorage.getItem(TS_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function setPrefs(next: Prefs, opts: { silent?: boolean; at?: number } = {}) {
  next = fixRenamedIds(next);
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.setItem(TS_KEY, String(opts.at ?? Date.now()));
  } catch {
    /* storage pieno o disabilitato */
  }
  listeners.forEach((l) => l());
  if (!opts.silent) onChange?.(next);
}

/** Ridisegna chi usa le preferenze senza cambiarle (es. quando arriva il database degli atleti). */
export function refreshPrefsView() {
  if (!cache) return;
  cache = { ...cache };
  listeners.forEach((l) => l());
}

export function updatePrefs(fn: (p: Prefs) => Prefs) {
  setPrefs(fn(read()));
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePrefs(): [Prefs, (fn: (p: Prefs) => Prefs) => void] {
  const prefs = useSyncExternalStore(subscribe, read, () => SERVER_PREFS);
  const update = useCallback((fn: (p: Prefs) => Prefs) => updatePrefs(fn), []);
  return [prefs, update];
}

/* ---------- helper di modifica ---------- */
export function toggleIn(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
