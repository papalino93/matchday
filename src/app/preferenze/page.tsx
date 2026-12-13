import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { PrefsView } from "@/views/prefs";

export const metadata: Metadata = { title: "Preferenze", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PrefsView />
    </Suspense>
  );
}
