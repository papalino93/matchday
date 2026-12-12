"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { api, refreshAccount } from "@/lib/account";
import { LogoMark } from "@/components/logo";

const ERRORS: Record<string, string> = {
  expired: "Questo link è scaduto o è già stato usato. Chiedine uno nuovo: arriva in pochi secondi.",
  email_linked: "Questa email è già collegata a un altro account matchday.",
  too_many: "Troppi tentativi: riprova tra un po'.",
};

/** Pagina del link email: l'accesso parte solo al tocco del pulsante. */
export function ConfirmLogin() {
  use(browser("L'accesso avviene nel browser."));
  const token = useSearchParams().get("t") ?? "";
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [err, setErr] = useState("");

  async function go() {
    setState("busy");
    const r = await api<{ error?: string }>("/api/auth/verify", "POST", { token });
    if (r.ok) {
      await refreshAccount();
      router.replace("/account?ok=email");
      return;
    }
    setState("error");
    setErr(ERRORS[r.data.error ?? ""] ?? "Accesso non riuscito. Riprova o chiedi un nuovo link.");
  }

  return (
    <div className="pt-12 sm:pt-20 max-w-md mx-auto text-center">
      <div className="w-fit mx-auto"><LogoMark size={64} /></div>
      <h1 className="text-3xl font-black mt-5">Entra in matchday</h1>
      {!token ? (
        <p className="text-muted mt-3">Link non valido. <Link href="/account" className="underline">Chiedine uno nuovo</Link>.</p>
      ) : state === "error" ? (
        <>
          <p role="alert" className="text-[#ffd9e6] mt-3">{err}</p>
          <Link href="/account" className="inline-block mt-6 rounded-full bg-gold text-navy-950 font-display font-bold px-6 py-3">Chiedi un nuovo link</Link>
        </>
      ) : (
        <>
          <p className="text-muted mt-3">Tocca il pulsante per completare l&apos;accesso su questo dispositivo.</p>
          <button type="button" onClick={go} disabled={state === "busy"}
            className="mt-7 w-full rounded-full bg-gold text-navy-950 font-display font-bold px-6 py-4 text-base hover:bg-gold-hi disabled:opacity-60">
            {state === "busy" ? "Accesso in corso…" : "Accedi"}
          </button>
        </>
      )}
    </div>
  );
}
