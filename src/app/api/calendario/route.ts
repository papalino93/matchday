import { decodePrefs, isFavorite, matchReason } from "@/lib/prefs";
import { buildIcs } from "@/lib/ics";
import { eventsInRange } from "@/data/events";
import { addDays, dayKey } from "@/lib/time";
import { loadPeople } from "@/lib/people";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const prefs = decodePrefs(url.searchParams.get("p"));
  if (prefs.athletes.length) await loadPeople();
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
