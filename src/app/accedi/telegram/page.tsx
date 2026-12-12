import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { TelegramReturn } from "@/views/telegram-return";

export const metadata: Metadata = { title: "Accesso con Telegram", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TelegramReturn />
    </Suspense>
  );
}
