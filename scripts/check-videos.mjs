// Controlla data/videos.json: ogni video deve esistere su YouTube (oEmbed, senza chiavi) ed essere di un canale
// ufficiale (lega, federazione, club, broadcaster con i diritti). Aggiorna titolo e canale con quelli veri.
// uso: node scripts/check-videos.mjs [--write]
import fs from "node:fs";

const FILE = new URL("../data/videos.json", import.meta.url);
const OFFICIAL = new Set(JSON.parse(fs.readFileSync(new URL("../data/video-channels.json", import.meta.url), "utf8")).channels);
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const events = new Set(JSON.parse(fs.readFileSync(new URL("../data/events.json", import.meta.url), "utf8")).events.map((e) => e.id));

let bad = 0;
for (const [eventId, list] of Object.entries(data.events)) {
  if (!events.has(eventId)) { console.log(`✗ evento sconosciuto: ${eventId}`); bad++; }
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
