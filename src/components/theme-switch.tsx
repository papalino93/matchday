"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { showToast } from "@/components/toast";
import { readThemeChoice, setThemeChoice, subscribeTheme, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { v: ThemeChoice; label: string; icon: ReactNode }[] = [
  {
    v: "light",
    label: "Chiaro",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    ),
  },
  {
    v: "dark",
    label: "Scuro",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    ),
  },
  {
    v: "auto",
    label: "Automatico",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

const TOAST: Record<ThemeChoice, string> = {
  light: "Tema chiaro",
  dark: "Tema scuro",
  auto: "Tema automatico: chiaro di giorno, scuro dal tramonto",
};

/** Selettore Chiaro / Scuro / Automatico: un tocco e il sito cambia. */
export function ThemeSwitch({ withLabels = false, className = "" }: { withLabels?: boolean; className?: string }) {
  const choice = useSyncExternalStore(subscribeTheme, readThemeChoice, () => "auto" as ThemeChoice);
  return (
    <div role="radiogroup" aria-label="Tema del sito" className={`inline-flex rounded-full border border-line bg-fg/[0.04] p-0.5 ${className}`}>
      {OPTIONS.map((o) => {
        const on = choice === o.v;
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={withLabels ? undefined : `Tema ${o.label.toLowerCase()}`}
            title={o.label}
            onClick={() => {
              setThemeChoice(o.v);
              if (!withLabels) showToast(TOAST[o.v]);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full transition-colors ${
              withLabels ? "px-3.5 py-2 text-[13px] font-display font-semibold max-[359px]:px-2 max-[359px]:gap-1 max-[359px]:text-xs" : "size-9 sm:size-8 max-[359px]:size-8"
            } ${on ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
          >
            {o.icon}
            {withLabels && o.label}
          </button>
        );
      })}
    </div>
  );
}
