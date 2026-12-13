import type { Metadata } from "next";
import { Suspense } from "react";
import { BigEventsFallback } from "@/components/seo";
import { BigEventsView } from "@/views/big-events";

export const metadata: Metadata = {
  title: "Grandi eventi sportivi: calendario, orari e TV",
  description: "Mondiali, Europei, grandi giri e finali dei prossimi 12 mesi: programma, italiani in gara e canali TV.",
};

export default function Page() {
  return (
    <Suspense fallback={<BigEventsFallback />}>
      <BigEventsView />
    </Suspense>
  );
}
