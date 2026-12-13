import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { EventView } from "@/views/event";
import { eventById } from "@/data/events";
import { competitionOf } from "@/data/competitions";
import { sportOf } from "@/data/sports";
import { dayKey, longDate } from "@/lib/time";
import { timeLabel } from "@/lib/events";
import { headTitle } from "@/lib/describe";

export async function generateMetadata({ params }: PageProps<"/evento/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = eventById(decodeURIComponent(id));
  if (!e) return { title: "Evento non trovato", robots: { index: false } };
  const c = competitionOf(e.competitionId);
  const k = dayKey(new Date(e.start));
  // anno sempre: l'anteprima del link può essere letta mesi dopo
  const when = `${longDate(k)} ${k.slice(0, 4)}${e.timeTbd ? "" : `, ore ${timeLabel(e)}`}`;
  const tv = e.tv.length ? ` In TV: ${e.tv.map((t) => t.name).join(", ")}.` : "";
  const description = `${sportOf(e.sportId).emoji} ${c.name}${e.phase ? ` · ${e.phase}` : ""} · ${when}.${tv}`;
  // condiviso su WhatsApp "Slalom maschile" da solo non dice nulla: "Sci alpino · Slalom maschile"
  const name = headTitle(e);
  const title = `${name} · ${when}`;
  return {
    title,
    description,
    alternates: { canonical: `/evento/${encodeURIComponent(e.id)}` },
    openGraph: { title: `${name} · matchday`, description },
    twitter: { title: `${name} · matchday`, description },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventView />
    </Suspense>
  );
}
