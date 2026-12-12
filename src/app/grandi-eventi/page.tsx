import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { BigEventsView } from "@/views/big-events";

export const metadata: Metadata = {
  title: "Grandi eventi",
  description: "Mondiali, Europei, grandi giri e finali dei prossimi 12 mesi: programma, italiani in gara e canali TV.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BigEventsView />
    </Suspense>
  );
}
