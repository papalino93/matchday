"use client";

import { useSyncExternalStore } from "react";

/** Come mostrare le liste di eventi: raggruppate per sport e competizione, o tutte in fila per orario. */
export type ViewMode = "sport" | "time";
const KEY = "matchday:view";
const listeners = new Set<() => void>();

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "time" ? "time" : "sport";
  } catch {
    return "sport";
  }
}

export function setViewMode(m: ViewMode) {
  try {
    if (m === "sport") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, m);
  } catch {
    /* modalità privata: vale solo per questa visita */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (ev: StorageEvent) => ev.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useViewMode(): [ViewMode, (m: ViewMode) => void] {
  return [useSyncExternalStore(subscribe, read, () => "sport" as const), setViewMode];
}
