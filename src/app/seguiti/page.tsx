import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { FollowingView } from "@/views/following";

export const metadata: Metadata = {
  title: "Seguiti: le tue squadre e i tuoi atleti",
  description: "Per ogni squadra e atleta che segui: la prossima gara, contro chi, a che ora e dove vederla in TV.",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FollowingView />
    </Suspense>
  );
}
