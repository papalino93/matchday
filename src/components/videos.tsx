import type { SportEvent } from "@/lib/types";

/**
 * «Rivedi»: link ai video ufficiali su YouTube con l'anteprima. Niente player incorporato:
 * la pagina resta leggera e YouTube non entra finché non tocchi.
 */
export function VideoLinks({ videos, className = "" }: { videos: NonNullable<SportEvent["videos"]>; className?: string }) {
  if (!videos.length) return null;
  return (
    <section className={className} aria-labelledby="rivedi">
      <h2 id="rivedi" className="tag text-gold-tx mb-1">Rivedi</h2>
      <p className="text-sm text-muted mb-3">Per farti un&apos;idea: video ufficiali, si aprono su YouTube.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {videos.map((v) => (
          <li key={v.id}>
            <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-2xl border border-line bg-navy-900 p-2.5 pr-4 hover:border-line-strong hover:bg-navy-800 transition-colors">
              <span className="relative shrink-0 w-32 aspect-video rounded-xl overflow-hidden bg-fg/5">
                {/* anteprima statica di YouTube: un'immagine, nessuno script */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" width={320} height={180} loading="lazy" decoding="async"
                  referrerPolicy="no-referrer" className="size-full object-cover" />
                <span aria-hidden className="absolute inset-0 grid place-items-center">
                  <span className="grid place-items-center size-9 rounded-full bg-black/65 text-white text-sm group-hover:bg-[#ff0033] transition-colors">▶</span>
                </span>
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-sm leading-snug line-clamp-2">{v.label}</span>
                <span className="block text-xs text-muted mt-1 truncate">{v.channel} · YouTube<span aria-hidden> ↗</span><span className="sr-only"> (si apre in una nuova scheda)</span></span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
