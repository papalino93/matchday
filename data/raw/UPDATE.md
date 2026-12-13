# Aggiornamento automatico dei dati di matchday

Queste istruzioni le esegue un'attività programmata di Claude (sessione cloud nuova a ogni giro).
Il formato dei file è descritto in `BRIEF.md` e `BRIEF-12M.md` (stessa cartella): rileggili prima di iniziare.

## Regole fisse (non negoziabili)
- Repository: `github.com/papalino93/matchday`, branch `main`. Usa SOLO l'account GitHub papalino93.
- Prima di qualunque commit: `git config user.name "papalino93"` e `git config user.email "papalino93@gmail.com"`.
- Non toccare nient'altro: niente impostazioni Vercel, niente variabili d'ambiente, niente add-on, niente servizi a pagamento.
- Non scrivere mai token o chiavi in file, log o messaggi.
- **Mai inventare**: date, orari, canali e risultati solo se verificati su fonti web (siti ufficiali, Lega Serie A, FIS, UCI, Sky, Rai, Gazzetta, OA Sport…). Se non è certo: `time: null` + `timeTbd: true`, `tv: []`.
- Fai **un solo commit** per giro (ogni commit genera un deploy Vercel). Se non cambia nulla, non fare commit.

## Giro giornaliero (domenica–venerdì): "leggero"
Obiettivo: i prossimi 3 giorni perfetti, più i risultati degli ultimi 2 giorni.
1. Leggi `data/events.json` (è generato: non modificarlo a mano; le fonti degli eventi sono indici `src` nella tabella `sources`) e individua gli eventi da ieri l'altro a dopodomani (ora italiana).
2. Per gli eventi **già giocati** (sempre, a ogni giro, per tutti quelli degli ultimi 2 giorni):
   - `result` (es. "2-1", "1° Brignone", "Italia campione") nel file raw di provenienza, solo se verificato;
   - `recap`: **resoconto di 2–4 frasi** (max ~600 caratteri) su com'è andata: chi ha vinto e come, il momento chiave (gol, rimonta, distacchi), gli **italiani in primo piano** (piazzamento, tempo/distacco, cosa significa per classifica o qualificazione). Tono giornalistico, fattuale, in italiano; solo fatti verificati su almeno una fonte affidabile (aggiungila in `sources`), niente frasi di colore inventate. Se non trovi fonti affidabili, niente `recap`.
3. Per gli eventi dei **prossimi 3 giorni**: controlla e correggi orari (togli `timeTbd` quando l'orario è ufficiale), canali TV (in chiaro sì/no), sedi, rinvii, italiani convocati.
4. Aggiungi eventi nuovi dei prossimi 3 giorni che mancano (es. turni di coppa appena sorteggiati, finali giovanili con l'Italia).
4b. **Momenti caldi (fondamentale: è ciò che rende matchday diverso)**. Per i prossimi 3 giorni chiediti, sport per sport: dove un italiano si gioca qualcosa di grosso?
   - Tornei a eliminazione (tennis, padel, scherma, judo, boxe, coppe): appena un italiano passa il turno, aggiungi o aggiorna gli eventi di **semifinale e finale** con `phase` ("Semifinale"/"Finale"), `athletes` (o `home`/`away`), `italians: true`, orario e canale TV. Gli italiani in finale o in semifinale vengono evidenziati in automatico (🔥) anche a chi segue lo sport solo per i grandi eventi.
   - Corse a tappe e classifiche (Giro, Tour, Vuelta, Coppa del Mondo, MotoGP/F1 a fine stagione, Sei Nazioni): se un italiano è leader, sul podio a poche tappe dalla fine o può vincere un titolo, metti nel campo `"hot"` la frase (≤ 60 caratteri), es. "Ciccone in maglia rossa", "Bezzecchi si gioca il Mondiale", "Italia per il Grande Slam". Togli `"hot"` quando non è più vero.
   - Mai inventare: solo situazioni verificate oggi su fonti affidabili.
4c. **Video «Rivedi»** per i principali eventi dei prossimi 7 giorni che non ne hanno (partite di Serie A e coppe, gare di Coppa del Mondo, grandi eventi): in `data/videos.json` (per id evento, max 2) gli highlights ufficiali dell'ultimo precedente tra le stesse squadre o dell'edizione precedente della stessa gara. Cerca con `node scripts/yt-search.mjs "<query>"`, solo canali in `data/video-channels.json` (mai fan o ricaricamenti), etichetta breve in italiano senza spoiler sull'evento che deve giocarsi (es. "Ultimo precedente · Roma – Lazio 2-0, aprile 2026"). Poi `node scripts/check-videos.mjs --write`: deve finire con "tutto ok", altrimenti togli i video che non passano.
5. Le modifiche vanno nei file `data/raw/*.json` (cerca l'evento per data + competizione + titolo). Eventi nuovi senza file adatto: `data/raw/aggiornamenti.json` (stesso formato).
6. `node scripts/build-data.mjs` → controlla gli avvisi (sport sconosciuti, competizioni create d'ufficio: correggi l'id invece di crearne di nuove).
7. `npm ci` (se serve) e `npm run build`: deve passare. Se fallisce, correggi i dati, non il codice dell'app.
8. Commit "Dati: aggiornamento del <data>" e `git push origin main`.

## Giro del sabato mattina: "completo" (prossimi 12 mesi)
Come il giro giornaliero, più il rinnovo dei 12 mesi successivi:
1. Fai il giro giornaliero (punti 1–5).
2. Rinnova i calendari dei prossimi 12 mesi per area, con al massimo 6 sotto-agenti in parallelo
   (uno per area, ciascuno riscrive il proprio file `data/raw/y-<area>.json` seguendo `BRIEF.md` + `BRIEF-12M.md`):
   `y-calcio` (Serie A, coppe europee, nazionali, femminile, Primavera), `y-squadre` (basket, volley, rugby, pallanuoto, pallamano),
   `y-invernali`, `y-motori-tennis` (+ `y-freccette`: Mondiali PDC, Premier League, major, World Cup), `y-ciclismo-atletica-acqua`, `y-olimpici` (+ `giovanili` per le nazionali giovanili italiane).
   Ogni sotto-agente: conserva gli eventi già presenti e verificati, aggiunge quelli appena pubblicati, corregge date/orari cambiati,
   toglie gli eventi cancellati, sposta in avanti la finestra (da oggi a oggi + 12 mesi).
3. Gli eventi passati da più di 7 giorni possono restare (servono per i risultati) ma non serve aggiornarli.
4. Punti 6–8 del giro giornaliero.

## Riepilogo finale
Chiudi con un riepilogo in italiano di 5–10 righe: quanti eventi aggiunti/corretti, eventuali lacune, se il deploy è partito.
