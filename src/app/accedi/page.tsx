import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { ConfirmLogin } from "@/views/confirm-login";

export const metadata: Metadata = { title: "Accedi", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ConfirmLogin />
    </Suspense>
  );
}
