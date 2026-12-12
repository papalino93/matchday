import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { EventView } from "@/views/event";

export const metadata: Metadata = { title: "Evento" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventView />
    </Suspense>
  );
}
