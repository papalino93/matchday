import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line mt-8 mb-20 md:mb-0">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row gap-3 justify-between text-xs text-muted">
        <p>
          matchday · orari in ora italiana. Dati raccolti da fonti pubbliche, citate in ogni evento: verifica sempre
          sui canali ufficiali.
          <span className="block mt-1.5 tabular-nums text-white/60">
            Versione {process.env.NEXT_PUBLIC_APP_VERSION} · build {process.env.NEXT_PUBLIC_BUILD_SHA}
          </span>
        </p>
        <nav className="flex gap-4">
          <Link href="/info" className="hover:text-white">Come funziona</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
