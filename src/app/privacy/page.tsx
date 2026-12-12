import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return (
    <div className="pt-6 max-w-3xl mx-auto prose-invert">
      <p className="tag text-gold-hi">Privacy</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-1">I tuoi dati, in breve</h1>
      <div className="mt-6 space-y-4 text-[#c5cddc] leading-relaxed">
        <p><b className="text-white">Senza accesso</b> le preferenze restano solo nel tuo browser (localStorage). Non usiamo cookie di profilazione né pubblicità.</p>
        <p><b className="text-white">Con l&apos;accesso</b> salviamo: l&apos;email o l&apos;identificativo Telegram che usi per entrare, le tue preferenze, i promemoria e, se le attivi, le iscrizioni alle notifiche. Servono solo a far funzionare matchday.</p>
        <p>Le email partono tramite Brevo; i dati sono su un database Postgres (Neon) in Europa e il sito è ospitato su Vercel. Il codice di accesso via email scade dopo 15 minuti, vale una volta sola e solo sul dispositivo che l&apos;ha chiesto.</p>
        <p>Puoi esportare le preferenze o cancellare l&apos;account in qualsiasi momento dalla pagina Account: la cancellazione elimina tutti i dati collegati.</p>
      </div>
    </div>
  );
}
