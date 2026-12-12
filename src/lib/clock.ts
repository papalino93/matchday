"use client";

import { useSyncExternalStore } from "react";

let now = typeof window === "undefined" ? 0 : Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((x) => x());
    }, 30_000);
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function snapshot() {
  if (!now && typeof window !== "undefined") now = Date.now();
  return now;
}

/** Ora corrente, aggiornata ogni 30 secondi. Da usare in componenti solo-browser. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribe,
    snapshot,
    snapshot,
  );
}
