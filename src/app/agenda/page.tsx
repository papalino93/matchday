import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { AgendaView } from "@/views/agenda";

export const metadata: Metadata = {
  title: "Agenda sportiva: lo sport in TV nei prossimi giorni",
  description: "Partite e gare dei prossimi giorni con orari in ora italiana e canali TV, sport per sport.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AgendaView />
    </Suspense>
  );
}
