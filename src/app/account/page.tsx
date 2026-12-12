import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { AccountView } from "@/views/account";

export const metadata: Metadata = {
  title: "Account",
  description: "Accedi con Telegram o con un codice via email: preferenze sincronizzate e promemoria prima dei tuoi eventi.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountView />
    </Suspense>
  );
}
