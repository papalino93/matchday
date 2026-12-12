"use client";

import { useEffect } from "react";
import { refreshAccount } from "@/lib/account";

/** Collega le preferenze all'account (se c'è) e registra il service worker delle notifiche. */
export function AccountSync() {
  useEffect(() => {
    refreshAccount();
    const onFocus = () => {
      if (document.visibilityState === "visible") refreshAccount();
    };
    document.addEventListener("visibilitychange", onFocus);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, []);
  return null;
}
