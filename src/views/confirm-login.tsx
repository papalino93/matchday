import Link from "next/link";
import { LogoMark } from "@/components/logo";

/** Vecchi link email: ora l'accesso via email usa un codice di 6 cifre. */
export function ConfirmLogin() {
  return (
    <div className="pt-12 sm:pt-20 max-w-md mx-auto text-center">
      <div className="w-fit mx-auto"><LogoMark size={64} /></div>
      <h1 className="text-3xl font-black mt-5">Entra in matchday</h1>
      <p className="text-muted mt-3">
        Ora l&apos;accesso via email funziona con un <b className="text-white">codice di 6 cifre</b>: lo scrivi direttamente
        nell&apos;app o nella pagina dove l&apos;hai chiesto, anche sull&apos;app installata su iPhone.
      </p>
      <Link href="/account" className="inline-block mt-7 rounded-full bg-gold text-navy-950 font-display font-bold px-6 py-3.5 hover:bg-gold-hi">
        Chiedi il codice
      </Link>
    </div>
  );
}
