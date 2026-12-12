import { decodePrefs, isFavorite, matchReason } from "@/lib/prefs";
import { buildIcs } from "@/lib/ics";
import { eventsInRange } from "@/data/events";
import { addDays, dayKey } from "@/lib/time";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const prefs = decodePrefs(url.searchParams.get("p"));
  const today = dayKey(new Date());
  const events = eventsInRange(addDays(today, -7), 38).filter((e) => matchReason(prefs, e));
  const body = buildIcs(events, {
    origin: url.origin,
    name: "matchday",
    alarmMinutes: prefs.reminderMinutes,
    alarmFor: (e) => isFavorite(prefs, e) || prefs.reminders.includes(e.id),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="matchday.ics"',
      "Cache-Control": "public, max-age=1800, s-maxage=1800",
    },
  });
}
