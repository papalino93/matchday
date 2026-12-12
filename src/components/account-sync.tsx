"use client";

import { useEffect } from "react";
import { checkTelegram, pendingTelegram, refreshAccount } from "@/lib/account";

/** Collega le preferenze all'account (se c'è) e registra il service worker delle notifiche. */
export function AccountSync() {
  useEffect(() => {
    // accesso Telegram lasciato a metà (es. iOS ha chiuso l'app mentre eri su Telegram)
    const resume = () => {
      const p = pendingTelegram();
      if (p && !location.pathname.startsWith("/account")) checkTelegram(p.token);
    };
    refreshAccount();
    resume();
    const onFocus = () => {
      if (document.visibilityState !== "visible") return;
      refreshAccount();
      resume();
    };
    document.addEventListener("visibilitychange", onFocus);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, []);
  return null;
}
