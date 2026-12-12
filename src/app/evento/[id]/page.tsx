import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { EventView } from "@/views/event";
import { eventById } from "@/data/events";
import { competitionOf } from "@/data/competitions";
import { sportOf } from "@/data/sports";
import { dayKey, longDate } from "@/lib/time";
import { timeLabel } from "@/lib/events";

export async function generateMetadata({ params }: PageProps<"/evento/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = eventById(decodeURIComponent(id));
  if (!e) return { title: "Evento", robots: { index: false } };
  const c = competitionOf(e.competitionId);
  const when = `${longDate(dayKey(new Date(e.start)))}${e.timeTbd ? "" : `, ore ${timeLabel(e)}`}`;
  const tv = e.tv.length ? ` In TV: ${e.tv.map((t) => t.name).join(", ")}.` : "";
  const description = `${sportOf(e.sportId).emoji} ${c.name}${e.phase ? ` · ${e.phase}` : ""} · ${when}.${tv}`;
  const title = `${e.title} · ${when}`;
  return {
    title,
    description,
    alternates: { canonical: `/evento/${encodeURIComponent(e.id)}` },
    openGraph: { title: `${e.title} · matchday`, description },
    twitter: { title: `${e.title} · matchday`, description },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventView />
    </Suspense>
  );
}
