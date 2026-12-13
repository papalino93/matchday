# Brief ricerca calendari reali per matchday

matchday è un'agenda sportiva personale italiana. Ci servono gli eventi REALI
nel periodo **sabato 12 dicembre 2026 → domenica 10 gennaio 2027** (incluso).
Oggi è sabato 12 dicembre 2026, ore ~21 italiane.

## Regole
- Solo informazioni verificate su fonti web (siti ufficiali di leghe/federazioni,
  calendari FIS/IBU, Lega Serie A, Gazzetta, Sky Sport, Eurosport, OA Sport, ecc.).
  **Mai inventare** partite, orari, canali o risultati. Se un dato non è certo, omettilo
  (es. "time": null se l'orario non è ancora fissato; "tv": [] se il canale non è noto).
- Orari in **ora italiana** (Europe/Rome), formato "HH:MM".
- Testi in italiano. "description": 1-2 frasi giornalistiche e fattuali (perché conta,
  cosa c'è in palio), niente frasi inventate su formazioni o statistiche non verificate.
- "sources": 1-2 link alle pagine dove hai verificato il dato.
- Per eventi già conclusi (es. oggi 12 dicembre se già giocati) metti "result" solo se verificato,
  e "recap": resoconto di 2–4 frasi su com'è andata (vincitore, momento chiave, italiani), solo fatti verificati.
- "italians": true se in gara ci sono atleti o squadre italiane (squadre di club italiane incluse).
- "tv": canali italiani; "free": true se in chiaro (Rai, TV8, Italia 1, Canale 5, Sportitalia, SuperTennis, Nove).
  DAZN non è MAI in chiaro ("free": false, nome semplicemente "DAZN"), anche quando un evento è gratis con registrazione: se è così, scrivilo nella "description".
- Usa "competitionId" dalla lista qui sotto; se nessuno è adatto usa la stringa
  "mondiali-<sport>" / "europei-<sport>" se pertinente, altrimenti proponi un id nuovo
  in kebab-case e aggiungilo in "newCompetitions".
- "tier" (opzionale) solo per sovrascrivere la fascia della competizione su eventi speciali
- "laQual" (opzionale): gara che assegna posti per LA 2028, cosa c'è in palio (≤ 90 caratteri)
- "hot" (opzionale): perché OGGI l'evento è caldo per gli italiani, in ≤ 60 caratteri (es. "Ciccone in maglia rossa", "Italia in corsa per il titolo", "Brignone può vincere la Coppa di gigante"). Solo se verificato; toglilo quando non è più vero. Italiani in finale/semifinale vengono riconosciuti da soli dal campo "phase": non serve "hot".
  (es. una classica di sci come Bormio/Kitzbühel/Wengen = 2; una finale = 2/3).

## Formato di output
Scrivi un file JSON valido (UTF-8) nel percorso che ti è stato indicato:

```json
{
  "generatedAt": "2026-12-12T21:00:00+01:00",
  "notes": "eventuali note su lacune o incertezze",
  "newCompetitions": [{ "id": "...", "name": "...", "sportId": "...", "tier": 1 }],
  "events": [
    {
      "sportId": "calcio",
      "competitionId": "serie-a",
      "date": "2026-12-13",
      "time": "15:00",
      "title": "Fiorentina – Lazio",
      "home": "Fiorentina",
      "away": "Lazio",
      "phase": "15ª giornata",
      "venue": "Stadio Artemio Franchi, Firenze",
      "athletes": [],
      "italians": true,
      "italyNational": false,
      "tier": null,
      "tv": [{ "name": "DAZN", "free": false }],
      "description": "…",
      "sources": [{ "label": "Lega Serie A", "url": "https://…" }],
      "result": null
    }
  ]
}
```

- Partite a squadre: compila "home" e "away" con i nomi in italiano comune
  (es. "Inter", "Real Madrid", "Olimpia Milano", "Fiorentina Primavera", "Juventus Women").
- Gare individuali: "title" descrittivo (es. "Slalom gigante femminile"), "phase" = località,
  "athletes" = nomi completi degli italiani di punta attesi (solo se ragionevolmente certi).
- Gli sport validi (sportId): calcio, tennis, f1, motogp, ciclismo, basket, volley, sci-alpino,
  rugby, atletica, nuoto, tuffi, pallanuoto, scherma, ginnastica, biathlon, sci-fondo, salto,
  combinata-nordica, freestyle, snowboard, pattinaggio-figura, pattinaggio-velocita, short-track,
  hockey-ghiaccio, curling, bob, slittino, skeleton, sci-alpinismo, football-americano, padel, freccette,
  e gli altri sport olimpici in kebab-case italiano.

## competitionId esistenti

- olimpiadi-la-2028 = Olimpiadi Los Angeles 2028 (sport null, fascia 3)
- olimpiadi-invernali-2030 = Olimpiadi invernali Alpi francesi 2030 (sport null, fascia 3)
- serie-a = Serie A (sport calcio, fascia 1)
- coppa-italia = Coppa Italia (sport calcio, fascia 1)
- champions-league = Champions League (sport calcio, fascia 2)
- europa-league = Europa League (sport calcio, fascia 1)
- conference-league = Conference League (sport calcio, fascia 1)
- primavera-1 = Primavera 1 (sport calcio, fascia 1)
- serie-a-femminile = Serie A Femminile (sport calcio, fascia 1)
- nazionale-calcio = Nazionale · qualificazioni e Nations League (sport calcio, fascia 2)
- premier-league = Premier League (sport calcio, fascia 1)
- liga = LaLiga (sport calcio, fascia 1)
- slam = Tornei del Grande Slam (sport tennis, fascia 2)
- atp-finals = ATP Finals (sport tennis, fascia 2)
- davis-cup = Coppa Davis · fase finale (sport tennis, fascia 2)
- masters-1000 = Masters 1000 (sport tennis, fascia 1)
- atp-500 = ATP 500 e 250 (sport tennis, fascia 1)
- united-cup = United Cup (sport tennis, fascia 1)
- f1-gp = Formula 1 · Gran Premi (sport f1, fascia 2)
- motogp-gp = MotoGP · Gran Premi (sport motogp, fascia 2)
- wsbk = Mondiale Superbike (sport superbike, fascia 1)
- grandi-giri = Grandi giri · Giro, Tour, Vuelta (sport ciclismo, fascia 2)
- monumenti = Classiche Monumento (Sanremo, Fiandre, Roubaix, Liegi, Lombardia) (sport ciclismo, fascia 2)
- world-tour = Altre corse WorldTour (sport ciclismo, fascia 1)
- ciclocross = Coppa del Mondo di ciclocross (sport ciclismo, fascia 1)
- lba = Serie A basket (LBA) (sport basket, fascia 1)
- eurolega = Eurolega (sport basket, fascia 1)
- eurolega-f4 = Eurolega · Final Four (sport basket, fascia 2)
- nba = NBA (sport basket, fascia 1)
- superlega = Superlega (sport volley, fascia 1)
- serie-a1-femminile-volley = Serie A1 femminile (sport volley, fascia 1)
- champions-volley = Champions League volley (sport volley, fascia 1)
- vnl = Volleyball Nations League (sport volley, fascia 2)
- cdm-sci = Coppa del Mondo di sci alpino (sport sci-alpino, fascia 1)
- cdm-biathlon = Coppa del Mondo di biathlon (sport biathlon, fascia 1)
- cdm-fondo = Coppa del Mondo di sci di fondo (sport sci-fondo, fascia 1)
- tour-de-ski = Tour de Ski (sport sci-fondo, fascia 2)
- cdm-snowboard = Coppa del Mondo di snowboard (sport snowboard, fascia 1)
- cdm-slittino = Coppa del Mondo di slittino (sport slittino, fascia 1)
- grand-prix-pattinaggio = Grand Prix di pattinaggio (sport pattinaggio-figura, fascia 1)
- cdm-short-track = World Tour short track (sport short-track, fascia 1)
- sei-nazioni = Sei Nazioni (sport rugby, fascia 2)
- champions-cup-rugby = Champions Cup (sport rugby, fascia 1)
- urc = United Rugby Championship (sport rugby, fascia 1)
- test-match = Test match autunnali (sport rugby, fascia 1)
- diamond-league = Diamond League (sport atletica, fascia 1)
- cross-europei = Europei di cross (sport atletica, fascia 2)
- settecolli = Trofeo Settecolli (sport nuoto, fascia 1)
- cdm-scherma = Coppa del Mondo di scherma (sport scherma, fascia 1)
- pallanuoto-serie-a = Serie A1 pallanuoto (sport pallanuoto, fascia 1)
- nfl = NFL (sport football-americano, fascia 1)
- premier-padel = Premier Padel (sport padel, fascia 1)
- mondiali-freccette = Mondiali di freccette PDC (sport freccette, fascia 3)
- premier-league-freccette = Premier League di freccette (sport freccette, fascia 2)
- pdc-major = Tornei major PDC (sport freccette, fascia 2)
- world-cup-freccette = World Cup of Darts (sport freccette, fascia 2)
- mondiali-<sport>, europei-<sport> per ogni sport (fascia 3)
