"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";

export const NAV = [
  { href: "/", label: "Oggi", icon: "🏠" },
  { href: "/agenda", label: "Agenda", icon: "🗒️" },
  { href: "/calendario", label: "Calendario", icon: "🗓️" },
  { href: "/olimpiadi", label: "Olimpiadi", icon: "🏅" },
  { href: "/preferenze", label: "Preferenze", icon: "⚙️" },
] as const;

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function SiteHeader() {
  return <HeaderInner path={usePathname()} />;
}

export function HeaderInner({ path }: { path: string }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-navy-950/70 border-b border-line">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label="matchday, vai a Oggi">
          <Logo />
        </Link>
        <nav aria-label="Principale" className="hidden md:flex gap-1 rounded-full border border-line bg-white/[0.04] p-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(path, n.href) ? "page" : undefined}
              className={`px-4 py-2 rounded-full font-display font-semibold text-[13px] transition-colors ${
                isActive(path, n.href) ? "bg-white text-navy-900" : "text-muted hover:text-white"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/account"
          aria-label="Account"
          className={`size-10 rounded-full border grid place-items-center transition-colors ${
            path.startsWith("/account") ? "bg-gold text-navy-950 border-transparent" : "border-line hover:border-line-strong"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
          </svg>
        </Link>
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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-navy-950/90 backdrop-blur-xl border-t border-line pb-[max(env(safe-area-inset-bottom),10px)] pt-2"
    >
      <ul className="flex justify-around">
        {NAV.map((n) => {
          const on = isActive(path, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-2 text-[11px] font-semibold ${on ? "text-white" : "text-muted"}`}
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
