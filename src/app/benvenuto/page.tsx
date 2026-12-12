import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { OnboardingView } from "@/views/onboarding";

export const metadata: Metadata = { title: "Benvenuto" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OnboardingView />
    </Suspense>
  );
}
