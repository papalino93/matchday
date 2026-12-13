import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { EventFallback, JsonLd, eventJsonLd } from "@/components/seo";
import { EventView } from "@/views/event";
import { allEventIds, eventById } from "@/data/events";
import { competitionOf } from "@/data/competitions";
import { sportOf } from "@/data/sports";
import { dayKey, longDate } from "@/lib/time";
import { timeLabel } from "@/lib/events";
import { headTitle } from "@/lib/describe";

export function generateStaticParams() {
  return allEventIds().map((id) => ({ id }));
}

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
  // è così che si cerca: «dove vedere Inter Milan in TV»
  const title = e.tv.length ? `Dove vedere ${name} in TV · ${when}` : `${name} · ${when}`;
  return {
    title,
    description,
    alternates: { canonical: `/evento/${encodeURIComponent(e.id)}` },
    openGraph: { title: `${name} · matchday`, description },
    twitter: { title: `${name} · matchday`, description },
  };
}

export default function Page({ params }: PageProps<"/evento/[id]">) {
  // l'id arriva solo a richiesta: lo scheletro resta per un istante, poi titolo, data e TV già nell'HTML
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventPage params={params} />
    </Suspense>
  );
}

async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = eventById(decodeURIComponent(id));
  return (
    <>
      {e && <JsonLd data={eventJsonLd(e)} />}
      <Suspense fallback={e ? <EventFallback e={e} /> : <PageSkeleton />}>
        <EventView />
      </Suspense>
    </>
  );
}
