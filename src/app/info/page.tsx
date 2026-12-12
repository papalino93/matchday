import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Come funziona" };

const FAQ: [string, string][] = [
  ["Da dove arrivano i dati?", "Da fonti pubbliche: siti ufficiali di leghe e federazioni, calendari FIS, IBU, UEFA, e testate sportive. Ogni evento cita le sue fonti. Il calendario dei prossimi 12 mesi viene ricontrollato ogni sabato mattina; gli orari dei giorni vicini più spesso."],
  ["Cosa sono le fasce ★?", "★★★ Olimpiadi, Mondiali ed Europei. ★★ i grandi appuntamenti di ogni sport: Slam, grandi giri, classiche Monumento come il Lombardia, Gran Premi, Sei Nazioni, classiche di sci. ★ la stagione regolare. Per ogni sport scegli se vedere tutto, solo i grandi eventi o niente, e puoi fare eccezioni competizione per competizione."],
  ["Perché un evento compare tra i miei?", "Perché coinvolge una squadra, un atleta o una competizione che segui, una nazionale italiana (se l'opzione è attiva), oppure rientra nel livello che hai scelto per quello sport. Nella pagina di ogni evento trovi il motivo."],
  ["Come funzionano i promemoria?", "Tocca la campanella su un evento. Puoi riceverli abbonandoti al calendario (Google, Apple, Outlook), con il bot Telegram o con le notifiche dell'app installata, dopo aver fatto l'accesso."],
  ["Gli orari sono affidabili?", "Sono in ora italiana e verificati sulle fonti, ma gli organizzatori possono cambiarli: per gli eventi lontani l'orario è spesso «da definire». Controlla sempre i canali ufficiali prima di un evento importante."],
  ["Devo registrarmi?", "No: le preferenze si salvano sul dispositivo. Con l'accesso (Telegram o link via email, senza password) le ritrovi ovunque e attivi i promemoria."],
];

export default function Page() {
  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <p className="tag text-gold-hi">Come funziona</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-1">Tutto quello che ti interessa, niente di più.</h1>
      <div className="mt-8 space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-line bg-navy-900 p-5 open:border-line-strong">
            <summary className="cursor-pointer font-display font-bold text-lg list-none flex justify-between gap-4">
              {q}<span className="text-gold-hi group-open:rotate-45 transition-transform" aria-hidden>+</span>
            </summary>
            <p className="text-[#c5cddc] mt-3 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8"><Link href="/preferenze" className="text-gold-hi underline">Vai alle preferenze →</Link></p>
    </div>
  );
}
