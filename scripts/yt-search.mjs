// Cerca su YouTube senza chiavi. uso: node scripts/yt-search.mjs "lazio roma highlights" → id | canale | titolo | pubblicato | durata
const q = process.argv.slice(2).join(" ");
const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=it&gl=IT`, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "it-IT" } });
const html = await r.text();
const i = html.indexOf("var ytInitialData = ");
const j = html.indexOf(";</script>", i);
if (i < 0 || j < 0) { console.log("nessun dato"); process.exit(0); }
const m = [null, html.slice(i + 20, j)];
const out = [];
(function walk(o) {
  if (!o || typeof o !== "object") return;
  if (o.videoRenderer) {
    const v = o.videoRenderer;
    out.push([v.videoId, v.ownerText?.runs?.[0]?.text, v.title?.runs?.map((x) => x.text).join(""), v.publishedTimeText?.simpleText, v.lengthText?.simpleText].join(" | "));
    return;
  }
  for (const k in o) walk(o[k]);
})(JSON.parse(m[1]));
console.log(out.slice(0, 12).join("\n"));
