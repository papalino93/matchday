"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

type Toast = { id: number; text: string; href?: string; cta?: string };
let current: Toast | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Mostra un breve messaggio in basso (uno alla volta). */
export function showToast(text: string, link?: { href: string; cta: string }) {
  current = { id: Date.now(), text, href: link?.href, cta: link?.cta };
  emit();
}

export function Toaster() {
  const t = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => {
      if (current?.id === t.id) {
        current = null;
        emit();
      }
    }, t.href ? 6500 : 3500);
    return () => clearTimeout(timer);
  }, [t]);
  return (
    <div aria-live="polite" className="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6">
      {t && (
        <div key={t.id} className="toast-in pointer-events-auto max-w-md w-full sm:w-auto rounded-2xl border border-line-strong bg-navy-900/95 backdrop-blur-xl px-4 py-3 shadow-[0_12px_40px_-12px_rgba(0,0,0,.8)] flex items-center gap-3 text-sm">
          <span className="flex-1">{t.text}</span>
          {t.href && (
            <Link href={t.href} onClick={() => { current = null; emit(); }} className="shrink-0 font-display font-bold text-gold-hi hover:underline">
              {t.cta}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
