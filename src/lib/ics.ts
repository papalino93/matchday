import type { SportEvent } from "./types";
import { durationMin, eventDetails, eventSummary, statusOf } from "./events";
import { addDays, dayKey } from "./time";

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
function fmt(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
/** Spezza le righe a 75 ottetti come da RFC 5545. */
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 74) {
      out.push(cur);
      cur = " " + ch;
      bytes = 1 + b;
    } else {
      cur += ch;
      bytes += b;
    }
  }
  out.push(cur);
  return out.join("\r\n");
}

export function buildIcs(
  events: SportEvent[],
  opts: { origin: string; name?: string; alarmMinutes?: number | null; alarmFor?: (e: SportEvent) => boolean },
): string {
  const now = fmt(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//matchday//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(opts.name ?? "matchday")}`,
    "X-WR-TIMEZONE:Europe/Rome",
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
  ];
  for (const e of events) {
    const s = new Date(e.start);
    const end = new Date(s.getTime() + durationMin(e) * 60000);
    const url = `${opts.origin}/evento/${encodeURIComponent(e.id)}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@matchday`,
      `DTSTAMP:${now}`,
      ...(e.timeTbd
        ? [`DTSTART;VALUE=DATE:${dayKey(s).replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(dayKey(s), 1).replace(/-/g, "")}`]
        : [`DTSTART:${fmt(s)}`, `DTEND:${fmt(end)}`]),
      `SUMMARY:${esc(eventSummary(e) + (e.timeTbd ? " (orario da definire)" : ""))}`,
      // a gara finita il testo può contenere il risultato: nel calendario niente spoiler
      `DESCRIPTION:${esc(`${eventDetails(e, statusOf(e, Date.now()) !== "finished")}\n\n${url}`)}`,
      `URL:${url}`,
    );
    if (e.venue) lines.push(`LOCATION:${esc(e.venue)}`);
    const alarm = opts.alarmMinutes;
    if (alarm != null && !e.timeTbd && (!opts.alarmFor || opts.alarmFor(e))) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(eventSummary(e))}`,
        `TRIGGER:-PT${Math.max(0, Math.round(alarm))}M`,
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
