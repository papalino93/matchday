import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { TodayView } from "@/views/today";

export default function Home() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TodayView />
    </Suspense>
  );
}
