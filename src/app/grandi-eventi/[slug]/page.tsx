import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { BigEventFallback, JsonLd, bigEventJsonLd } from "@/components/seo";
import { BigEventView } from "@/views/big-events";
import { allBigEventSlugs, findBigEvent } from "@/lib/big-events";

export function generateStaticParams() {
  return allBigEventSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/grandi-eventi/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const b = findBigEvent(decodeURIComponent(slug));
  if (!b) return { title: "Evento non trovato", robots: { index: false } };
  const desc = `${b.name}: programma completo${b.italians ? ", italiani in gara" : ""} e canali TV su matchday.`;
  return { title: b.name, description: desc, openGraph: { title: `${b.name} · matchday`, description: desc } };
}

export default async function Page({ params }: PageProps<"/grandi-eventi/[slug]">) {
  const { slug } = await params;
  const b = findBigEvent(decodeURIComponent(slug));
  return (
    <>
      {b && <JsonLd data={bigEventJsonLd(b)} />}
      <Suspense fallback={b ? <BigEventFallback b={b} /> : <PageSkeleton />}>
        <BigEventView />
      </Suspense>
    </>
  );
}
