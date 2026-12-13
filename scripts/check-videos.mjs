// Controlla data/videos.json: ogni video deve esistere su YouTube (oEmbed, senza chiavi) ed essere di un canale
// ufficiale (lega, federazione, club, broadcaster con i diritti). Aggiorna titolo e canale con quelli veri.
// uso: node scripts/check-videos.mjs [--write] [--general]   (--general: controlla data/videos-general.json)
import fs from "node:fs";

const FILE = new URL(process.argv.includes("--general") ? "../data/videos-general.json" : "../data/videos.json", import.meta.url);
const OFFICIAL = new Set(JSON.parse(fs.readFileSync(new URL("../data/video-channels.json", import.meta.url), "utf8")).channels);
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const all = JSON.parse(fs.readFileSync(new URL("../data/events.json", import.meta.url), "utf8")).events;
const events = new Set(all.map((e) => e.id));
const comps = new Set(all.map((e) => e.competitionId));
const sports = new Set(all.map((e) => e.sportId));

// tre livelli: video del singolo evento, della competizione (per tutte le sue gare), dello sport («per capire cos'è»)
const groups = [
  ...Object.entries(data.events ?? {}).map(([k, l]) => ({ k, l, ok: events.has(k), what: "evento" })),
  ...Object.entries(data.competitions ?? {}).map(([k, l]) => ({ k, l, ok: comps.has(k), what: "competizione" })),
  ...Object.entries(data.sports ?? {}).map(([k, l]) => ({ k, l, ok: sports.has(k), what: "sport" })),
];
let bad = 0;
for (const { k: eventId, l: list, ok, what } of groups) {
  if (!ok) { console.log(`✗ ${what} sconosciuto: ${eventId}`); bad++; }
  for (const v of list) {
    if (!/^[\w-]{11}$/.test(v.id)) { console.log(`✗ id non valido: ${v.id} (${eventId})`); bad++; continue; }
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`)}&format=json`);
    if (!r.ok) { console.log(`✗ ${v.id} non disponibile (${r.status}) · ${eventId}`); bad++; continue; }
    const o = await r.json();
    if (!OFFICIAL.has(o.author_name)) { console.log(`✗ ${v.id} canale non ufficiale: ${o.author_name} · ${eventId}`); bad++; continue; }
    v.title = o.title;
    v.channel = o.author_name;
    console.log(`✓ ${v.id} ${o.author_name} · ${o.title}`);
  }
}
if (process.argv.includes("--write")) fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
console.log(bad ? `${bad} problemi` : "tutto ok");
process.exit(bad ? 1 : 0);
