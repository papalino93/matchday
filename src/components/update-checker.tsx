"use client";

import { useEffect } from "react";
import { showToast } from "@/components/toast";

const MINE = process.env.NEXT_PUBLIC_BUILD_SHA;

/**
 * L'app installata su iPhone può restare aperta per giorni con la versione vecchia.
 * Quando torni sull'app controlliamo se ne è uscita una nuova e, se sì, ricarichiamo.
 */
export function UpdateChecker() {
  // senza rete l'app mostra la copia salvata sul telefono: lo diciamo, e diciamo quando torna la rete
  useEffect(() => {
    const off = () => showToast("📡 Sei offline: stai vedendo i dati salvati sul telefono.");
    const on = () => showToast("Di nuovo online.");
    if (!navigator.onLine) off();
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);
  useEffect(() => {
    if (!MINE || MINE === "dev") return;
    let stale = false;
    let last = 0;
    const check = async () => {
      if (Date.now() - last < 60_000) return stale;
      last = Date.now();
      try {
        const r = await fetch("/api/build", { cache: "no-store" });
        const { build } = (await r.json()) as { build?: string | null };
        if (build && build !== MINE) stale = true;
      } catch {
        /* offline: riproviamo più tardi */
      }
      return stale;
    };
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      if (await check()) location.reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    const id = setInterval(check, 20 * 60_000);
    onVisible();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(id);
    };
  }, []);
  return null;
}
