import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { CalendarView } from "@/views/calendar";

export const metadata: Metadata = {
  title: "Calendario sportivo mese per mese",
  description: "Il calendario degli eventi sportivi mese per mese: partite, gare, grandi eventi e canali TV.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarView />
    </Suspense>
  );
}
