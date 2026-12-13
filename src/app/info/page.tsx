import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Come funziona",
  description: "Come matchday sceglie gli eventi, da dove arrivano i dati, promemoria, no-spoiler, canali TV e installazione come app.",
  alternates: { canonical: "/info" },
};

const FAQ: [string, string][] = [
  ["Da dove arrivano i dati?", "Da fonti pubbliche: siti ufficiali di leghe e federazioni, calendari FIS, IBU, UEFA, e testate sportive. Ogni evento cita le sue fonti. Il calendario dei prossimi 12 mesi viene ricontrollato ogni sabato mattina; gli orari dei giorni vicini più spesso."],
  ["Cosa vogliono dire «🏆 Mondiali» e «⭐ Grande evento»?", "Sono i tre livelli di importanza degli eventi. 🏆 Mondiali, Europei e Olimpiadi, più le giornate decisive dei tornei più prestigiosi (finale di uno Slam o di Champions League, ultima tappa di un grande giro): i titoli che contano di più. ⭐ Grande evento: gli appuntamenti più attesi di ogni sport, come Slam, grandi giri, Champions League, Gran Premi, Sei Nazioni, classiche di sci. Senza etichetta: la stagione regolare, cioè campionati e coppe. Per ogni sport scegli se vedere tutto (Sempre), solo i primi due livelli (Grandi eventi) o niente (Mai), e puoi fare eccezioni competizione per competizione."],
  ["Perché un evento compare tra i miei?", "Perché coinvolge una squadra, un atleta o una competizione che segui, una nazionale italiana (se l'opzione è attiva), oppure rientra nel livello che hai scelto per quello sport. Nella pagina di ogni evento trovi il motivo."],
  ["Come funzionano i promemoria?", "Tocca la campanella su un evento. Puoi riceverli collegando matchday al calendario del telefono (Google, Apple, Outlook: è gratis), con il bot Telegram o con le notifiche dell'app installata, dopo aver fatto l'accesso."],
  ["Ci sono aggiornamenti in diretta?", "Per sci alpino e scherma sì, sulle gare di cui ricevi il promemoria: a fine 1ª manche ti diciamo chi è in testa e dove sono gli italiani, poco prima che scendano gli azzurri in lotta (e i tuoi atleti) ti avvisiamo, poi il risultato finale; nella scherma, turno per turno, chi passa e chi esce. Ogni avviso ha il link ai tempi ufficiali FIS o al tabellone FIE. Si spengono dall'account. Per atletica e ciclismo non esistono dati in diretta gratuiti: lì restano i promemoria prima del via."],
  ["Gli orari sono affidabili?", "Sono in ora italiana e verificati sulle fonti, ma gli organizzatori possono cambiarli: per gli eventi lontani l'orario è spesso «da definire». Controlla sempre i canali ufficiali prima di un evento importante."],
  ["Dove vedo l'evento in TV?", "Ogni evento indica i canali e le piattaforme che lo trasmettono in Italia, quando sono noti; se il canale non è ancora stato annunciato trovi «TV da confermare», e lo aggiungiamo appena è ufficiale. Nell'Agenda puoi filtrare solo quelli in chiaro (Rai, TV8, Nove, Sportitalia…)."],
  ["Cos'è la modalità no-spoiler?", "Se la attivi nelle preferenze, i risultati restano coperti finché non tocchi «👁 Risultato». Vale anche per il testo che racconta com'è andata una gara finita, nel riassunto della giornata, nelle pagine dei grandi eventi e nel calendario del telefono: comodo se guardi le partite in differita."],
  ["Cosa trovo in «Grandi eventi»?", "Una pagina per ogni grande appuntamento dei prossimi mesi (Mondiali, Europei, Slam, grandi giri, Sei Nazioni…) con il programma giorno per giorno, gli italiani da seguire e dove vederlo. Per Los Angeles 2028 c'è una pagina dedicata."],
  ["Posso installarla come app?", "Sì. Su iPhone apri il sito in Safari o in Chrome, tocca Condividi e poi «Aggiungi alla schermata Home». Su Android, in Chrome, tocca il menu ⋮ e «Installa app». Così ricevi anche le notifiche dei promemoria."],
  ["Funziona senza internet?", "In parte sì, se l'hai installata come app: le pagine che hai già aperto restano salvate sul telefono e si aprono anche in metro o in aereo, con l'avviso «Sei offline». Appena torna la rete i dati si aggiornano da soli."],
  ["Cosa sono i «🔥 momenti caldi»?", "Sono eventi che diventano importanti per come stanno andando le cose: un italiano in finale a un Masters 1000, un italiano in testa alla classifica della Vuelta, l'Italia che si gioca il titolo. Li vedi tra i tuoi eventi anche negli sport che segui solo per i grandi eventi, con il motivo scritto accanto. Si spengono in Preferenze; gli sport su «Mai» restano nascosti."],
  ["Posso usare il sito in chiaro?", "Sì. In alto a destra tocca il sole per il tema chiaro, la luna per quello scuro, il cerchio per Automatico: di giorno è chiaro, dal tramonto passa allo scuro (e resta scuro se il telefono è in modalità scura). Lo trovi anche in Preferenze, sotto Opzioni."],
  ["E le donne? Il calcio femminile?", "Negli sport individuali (nuoto, sci, atletica, tennis, ciclismo…) uomini e donne sono alla pari: una gara di Sara Curtis conta quanto una di Thomas Ceccon. Anche il volley femminile, seguitissimo in Italia, entra come quello maschile. Nel calcio e nel basket invece i club femminili compaiono solo se li scegli tu: con «Calcio: Sempre» vedi i grandi club maschili, non la Serie A Women. Per vederla segui la squadra (es. Fiorentina Femminile, Juventus Women) o la competizione in Preferenze. Le nazionali femminili ci sono sempre se segui le nazionali italiane."],
  ["Perché non vedo le giovanili?", "Primavera, Under e juniores entrano solo se li cerchi: segui la squadra (es. Fiorentina Primavera) o la competizione in Preferenze, oppure accendi «Anche le giovanili» sotto le nazionali. Una finale importante con l'Italia giovanile compare comunque tra i momenti caldi."],
  ["Posso vedere gli eventi in ordine di orario?", "Sì. In Oggi, Agenda e Calendario c'è l'interruttore «Per sport / Per orario»: per sport raggruppa per competizione, per orario mette tutto in fila dal primo all'ultimo, con sport, competizione e canale TV su ogni riga. Una linea «Adesso» separa ciò che è già iniziato da ciò che deve ancora cominciare, e gli eventi conclusi si raccolgono in una riga che puoi aprire. La scelta resta salvata."],
  ["Cosa sono i cerchi colorati accanto alle partite?", "Le bandiere delle nazionali e i colori sociali dei club (strisce, metà, tinta unita): servono a riconoscere le squadre a colpo d'occhio. Non usiamo i loghi ufficiali, che sono marchi registrati."],
  ["Devo registrarmi?", "No: le preferenze si salvano sul dispositivo. Con l'accesso (Telegram o codice via email, senza password) le ritrovi su telefono, PC e app installata, e attivi i promemoria. Su ogni dispositivo entri con la stessa email."],
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function Page() {
  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      <p className="tag text-gold-tx">Come funziona</p>
      <h1 className="text-3xl sm:text-4xl font-black mt-1">Tutto quello che ti interessa, niente di più.</h1>
      <div className="mt-8 space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-line bg-navy-900 p-5 open:border-line-strong">
            <summary className="cursor-pointer font-display font-bold text-lg list-none flex justify-between gap-4">
              {q}<span className="text-gold-tx group-open:rotate-45 transition-transform" aria-hidden>+</span>
            </summary>
            <p className="text-ink-soft mt-3 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8"><Link href="/preferenze" className="text-gold-tx underline">Vai alle preferenze →</Link></p>
    </div>
  );
}
