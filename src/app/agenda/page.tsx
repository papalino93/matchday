import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { AgendaView } from "@/views/agenda";

export const metadata: Metadata = { title: "Agenda" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AgendaView />
    </Suspense>
  );
}
