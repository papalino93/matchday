import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { CalendarView } from "@/views/calendar";

export const metadata: Metadata = { title: "Calendario" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarView />
    </Suspense>
  );
}
