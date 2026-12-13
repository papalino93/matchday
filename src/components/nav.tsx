"use client";

import Link from "next/link";
import { ThemeSwitch } from "./theme-switch";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";

/** Menu desktop: tutte le sezioni. */
export const NAV = [
  { href: "/", label: "Oggi", icon: "🏠" },
  { href: "/agenda", label: "Agenda", icon: "🗒️" },
  { href: "/calendario", label: "Calendario", icon: "🗓️" },
  { href: "/grandi-eventi", label: "Grandi eventi", icon: "🏆" },
  { href: "/olimpiadi", label: "LA 2028", icon: "🏅" },
  { href: "/preferenze", label: "Preferenze", icon: "⚙️" },
] as const;

/** Barra in basso su mobile: 5 voci; "Eventi" raccoglie grandi eventi e Olimpiadi. */
const TABS = [
  { href: "/", label: "Oggi", icon: "🏠", also: [] as string[] },
  { href: "/agenda", label: "Agenda", icon: "🗒️", also: [] },
  { href: "/calendario", label: "Calendario", icon: "🗓️", also: [] },
  { href: "/grandi-eventi", label: "Eventi", icon: "🏆", also: ["/olimpiadi"] },
  { href: "/preferenze", label: "Preferenze", icon: "⚙️", also: ["/benvenuto"] },
];

function isActive(path: string, href: string, also: string[] = []) {
  if (href === "/") return path === "/";
  return path.startsWith(href) || also.some((a) => path.startsWith(a));
}

export function SiteHeader() {
  return <HeaderInner path={usePathname()} />;
}

export function HeaderInner({ path }: { path: string }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-navy-950/80 border-b border-line pt-[env(safe-area-inset-top)] safe-top-band">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 max-[359px]:px-3 max-[359px]:gap-2">
        <Link href="/" aria-label="matchday, vai a Oggi">
          <Logo />
        </Link>
        <nav aria-label="Principale" className="hidden lg:flex gap-1 rounded-full border border-line bg-fg/[0.04] p-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(path, n.href) ? "page" : undefined}
              className={`px-4 py-2 rounded-full font-display font-semibold text-[13px] transition-colors ${
                isActive(path, n.href) ? "bg-fg text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3 max-[359px]:gap-1.5">
        {/* sotto i 360 px il tema resta in Preferenze: in testata servono Seguiti e Account */}
        <ThemeSwitch className="max-[359px]:hidden" />
        <Link
          href="/seguiti"
          aria-label="Seguiti: le tue squadre e i tuoi atleti"
          title="Seguiti"
          className={`size-10 rounded-full border grid place-items-center transition-colors ${
            path.startsWith("/seguiti") ? "bg-gold text-deep border-transparent" : "border-line hover:border-line-strong"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
          </svg>
        </Link>
        <Link
          href="/account"
          aria-label="Account"
          className={`size-10 rounded-full border grid place-items-center transition-colors ${
            path.startsWith("/account") ? "bg-gold text-deep border-transparent" : "border-line hover:border-line-strong"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
          </svg>
        </Link>
        </div>
      </div>
    </header>
  );
}

export function TabBar() {
  return <TabBarInner path={usePathname()} />;
}

export function TabBarInner({ path }: { path: string }) {
  return (
    <nav
      aria-label="Principale"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-navy-950/90 backdrop-blur-xl border-t border-line pb-[max(env(safe-area-inset-bottom),10px)] pt-2"
    >
      <ul className="flex justify-around">
        {TABS.map((n) => {
          const on = isActive(path, n.href, n.also);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-2 text-[11px] font-semibold ${on ? "text-fg" : "text-muted"}`}
              >
                <span className={`text-xl leading-6 ${on ? "" : "grayscale opacity-70"}`} aria-hidden>
                  {n.icon}
                </span>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
