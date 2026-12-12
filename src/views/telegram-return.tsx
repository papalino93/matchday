"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { LogoMark } from "@/components/logo";

/** Legge il risultato di oauth.telegram.org (#tgAuthResult=…) e lo passa al server per la verifica. */
function parseResult(): URLSearchParams | null {
  const m = /tgAuthResult=([^&]+)/.exec(window.location.hash);
  if (!m) return null;
  try {
    let b64 = decodeURIComponent(m[1]).replace(/-/g, "+").replace(/_/g, "/");
    b64 += "=".repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))) as Record<string, unknown>;
    if (!json || typeof json !== "object" || !json.hash) return null;
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(json)) if (v !== null && v !== undefined) qs.set(k, String(v));
    return qs;
  } catch {
    return null;
  }
}

export function TelegramReturn() {
  use(browser("L'accesso avviene nel browser."));
  const [qs] = useState(parseResult);
  useEffect(() => {
    if (qs) window.location.replace(`/api/auth/telegram?${qs.toString()}`);
  }, [qs]);

  return (
    <div className="pt-16 sm:pt-24 max-w-md mx-auto text-center">
      <div className="w-fit mx-auto"><LogoMark size={64} /></div>
      {qs ? (
        <>
          <h1 className="text-2xl font-black mt-5">Accesso in corso…</h1>
          <p className="text-muted mt-2">Un attimo, stiamo verificando con Telegram.</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-black mt-5">Accesso non completato</h1>
          <p className="text-muted mt-2">Telegram non ha confermato l&apos;accesso. Riprova: ci vuole un attimo.</p>
          <Link href="/account" className="inline-block mt-6 rounded-full bg-gold text-navy-950 font-display font-bold px-6 py-3">Torna all&apos;account</Link>
        </>
      )}
    </div>
  );
}
