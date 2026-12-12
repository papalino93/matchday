# Integrazione al brief: calendario LUNGO (11 gennaio 2027 → 12 dicembre 2027)

Valgono TUTTE le regole di /home/user/matchday/data/raw/BRIEF.md, con queste aggiunte:

- Periodo: dall'11 gennaio 2027 al 12 dicembre 2027.
- Per eventi lontani spesso si conosce solo la data (o il weekend), non l'orario:
  - se la data è certa ma l'orario no: "time": null e "timeTbd": true;
  - se si conosce solo il weekend/turno (es. giornata di campionato con anticipi e posticipi
    da definire): metti la data della DOMENICA del turno, "time": null, "timeTbd": true,
    "dateApprox": true, e in "phase" il turno (es. "23ª giornata").
- Per eventi di più giorni (tornei, Mondiali, grandi giri) crea:
  - un evento per l'inizio e uno per la finale/gara decisiva con le date note;
  - per i grandi eventi (Mondiali, Slam, grandi giri, Olimpiadi) anche le giornate chiave
    (es. finali, tappe regine) se il programma è pubblicato. Non serve ogni singola partita
    di un torneo se il tabellone non esiste ancora.
- Priorità: copertura completa dei grandi appuntamenti (★★ e ★★★) e di tutte le partite delle
  squadre italiane principali; per i campionati regolari includi tutte le giornate pubblicate.
- Massimo circa 600 eventi per file: se serve, privilegia gli eventi più importanti e spiega in "notes".
