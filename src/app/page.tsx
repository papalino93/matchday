import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { JsonLd, WEBSITE_JSON_LD } from "@/components/seo";
import { TodayView } from "@/views/today";

export default function Home() {
  return (
    <>
      <JsonLd data={WEBSITE_JSON_LD} />
      <Suspense fallback={<PageSkeleton />}>
        <TodayView />
      </Suspense>
    </>
  );
}
