"use client";

import { useSyncExternalStore } from "react";
import { getPrefs, prefsUpdatedAt, setPrefs, setPrefsSync } from "./store";
import { defaultPrefs, type Prefs } from "./prefs";

export type AccountUser = {
  id: string;
  name: string | null;
  email: string | null;
  telegram: { username: string | null; photo: string | null } | null;
  telegramNotify: boolean;
  pushDevices: number;
  createdAt: string;
};
export type Features = { telegramBot: string | null; telegramBotId?: string | null; email: boolean; pushKey: string | null };
export type AccountState = { status: "loading" | "ready" | "offline"; user: AccountUser | null; features: Features; syncedAt: number | null };

const EMPTY_FEATURES: Features = { telegramBot: null, email: false, pushKey: null };
let state: AccountState = { status: "loading", user: null, features: EMPTY_FEATURES, syncedAt: null };
const SERVER_STATE: AccountState = state;
const listeners = new Set<() => void>();
const emit = (s: Partial<AccountState>) => {
  state = { ...state, ...s };
  listeners.forEach((l) => l());
};

/** Stato attuale dell'account, fuori da React (es. nei gestori di click). */
export function getAccount(): AccountState {
  return state;
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => SERVER_STATE,
  );
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { "content-type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : method === "GET" ? undefined : JSON.stringify({}),
    credentials: "same-origin",
    cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, status: 0, data: {} as T };
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

let timer: ReturnType<typeof setTimeout> | null = null;
async function pushPrefs(p: Prefs, at: number) {
  const r = await api("/api/me", "PATCH", { prefs: p, updatedAt: at });
  if (r.ok) emit({ syncedAt: Date.now() });
}

/** Carica l'account e allinea le preferenze (vince la modifica più recente). */
export async function refreshAccount() {
  const r = await api<{ user: AccountUser | null; prefs?: Prefs | null; prefsUpdatedAt?: string | null; features: Features }>("/api/me");
  if (!r.ok) {
    emit({ status: "offline" });
    return;
  }
  const { user, prefs, prefsUpdatedAt: serverAt, features } = r.data;
  emit({ status: "ready", user, features: features ?? EMPTY_FEATURES });
  if (!user) {
    setPrefsSync(null);
    return;
  }
  const localAt = prefsUpdatedAt();
  const remoteAt = serverAt ? Date.parse(serverAt) : 0;
  if (prefs && remoteAt > localAt) {
    // l'account è più aggiornato: adotta le sue preferenze, conservando i promemoria locali
    const local = getPrefs();
    const merged: Prefs = { ...defaultPrefs(), ...prefs, onboarded: true, revealed: local.revealed };
    setPrefs(merged, { silent: true, at: remoteAt });
    emit({ syncedAt: Date.now() });
  } else if (!prefs || localAt > remoteAt) {
    await pushPrefs(getPrefs(), localAt || Date.now());
  } else {
    emit({ syncedAt: Date.now() });
  }
  setPrefsSync((p) => {
    if (timer) clearTimeout(timer);
    const at = Date.now();
    timer = setTimeout(() => pushPrefs(p, at), 1200);
  });
}

export function resetAccount() {
  setPrefsSync(null);
  emit({ user: null, syncedAt: null });
}

/* ---------- Accesso Telegram in corso (sopravvive alla chiusura dell'app su iPhone) ---------- */
const TG_KEY = "matchday:tg-login";
export type PendingTelegram = { token: string; url: string; exp: number };
export function pendingTelegram(): PendingTelegram | null {
  try {
    const p = JSON.parse(localStorage.getItem(TG_KEY) ?? "null") as PendingTelegram | null;
    if (p && p.exp > Date.now()) return p;
    localStorage.removeItem(TG_KEY);
  } catch {}
  return null;
}
export function savePendingTelegram(p: PendingTelegram | null) {
  try {
    if (p) localStorage.setItem(TG_KEY, JSON.stringify(p));
    else localStorage.removeItem(TG_KEY);
  } catch {}
}
/** Controlla una volta se l'accesso Telegram è stato confermato nel bot. */
export async function checkTelegram(token: string): Promise<{ status?: string; result?: string }> {
  const r = await api<{ status?: string; result?: string }>("/api/auth/telegram-bot", "POST", { token });
  if (r.data.status === "ok" || r.data.status === "expired" || r.data.status === "linked_elsewhere") savePendingTelegram(null);
  if (r.data.status === "ok") await refreshAccount();
  return r.data;
}
