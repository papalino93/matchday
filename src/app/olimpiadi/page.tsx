import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { OlympicsView } from "@/views/olympics";

export const metadata: Metadata = {
  title: "Olimpiadi Los Angeles 2028",
  description: "Conto alla rovescia, orari italiani e la strada verso Los Angeles 2028.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OlympicsView />
    </Suspense>
  );
}
