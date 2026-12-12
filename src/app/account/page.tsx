import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return (
    <div className="pt-10 max-w-xl mx-auto text-center">
      <p className="tag text-gold-hi">Account</p>
      <h1 className="text-3xl font-black mt-2">Accesso in arrivo</h1>
      <p className="text-muted mt-3">A breve potrai entrare con Telegram o con un link via email. Intanto le preferenze sono salvate su questo dispositivo.</p>
      <Link href="/preferenze" className="inline-block mt-6 rounded-full bg-gold text-navy-950 font-display font-bold px-5 py-3">Vai alle preferenze</Link>
    </div>
  );
}
