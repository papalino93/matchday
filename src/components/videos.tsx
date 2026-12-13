"use client";

import { useEffect, useRef, useState } from "react";
import type { SportEvent } from "@/lib/types";

type Video = NonNullable<SportEvent["videos"]>[number];

/** Icona «play» nel rettangolo rosso, come quella di YouTube. */
function PlayMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" aria-hidden className={className}>
      <rect width="28" height="20" rx="5.5" fill="#ff0033" />
      <path d="M11.2 6v8l7-4z" fill="#fff" />
    </svg>
  );
}

/**
 * Un video ufficiale: anteprima grande, si riproduce qui al tocco.
 * Finché non lo tocchi è solo un'immagine: il player di YouTube (versione senza cookie) entra solo allora.
 */
export function VideoPlayer({ v, autoFocus = false }: { v: Video; autoFocus?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="m-0">
      <div className="relative aspect-video rounded-2xl overflow-hidden bg-black">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0`}
            title={v.label}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <button type="button" autoFocus={autoFocus} onClick={() => setOn(true)} aria-label={`Guarda il video: ${v.label}`} className="group absolute inset-0 size-full">
            {/* anteprima statica di YouTube: un'immagine, nessuno script */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" decoding="async"
              referrerPolicy="no-referrer" className="size-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
            <span aria-hidden className="absolute inset-0 grid place-items-center">
              <PlayMark className="w-16 drop-shadow-lg group-hover:scale-110 transition-transform" />
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-semibold text-sm leading-snug">{v.label}</span>
        <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-fg whitespace-nowrap">
          {v.channel} · YouTube<span aria-hidden> ↗</span><span className="sr-only"> (si apre in una nuova scheda)</span>
        </a>
      </figcaption>
    </figure>
  );
}

/** «Rivedi» nella pagina evento: i video si guardano lì, grandi. */
export function VideoLinks({ videos, className = "" }: { videos: Video[]; className?: string }) {
  if (!videos.length) return null;
  return (
    <section className={className} aria-labelledby="rivedi">
      <h2 id="rivedi" className="tag text-gold-tx mb-1">Rivedi</h2>
      <p className="text-sm text-muted mb-3">Per farti un&apos;idea: video ufficiali, tocca per guardarli qui.</p>
      <div className={`grid gap-5 ${videos.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {videos.map((v) => <VideoPlayer key={v.id} v={v} />)}
      </div>
    </section>
  );
}

/** Bottoncino video nelle righe e nelle schede: apre il video senza entrare nell'evento. */
export function VideoButton({ e, compact = false }: { e: SportEvent; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!e.videos?.length) return null;
  return (
    <>
      <button
        type="button"
        onClick={(ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={`Video: ${e.videos[0].label}`}
        title="Guarda il video"
        className={`${compact ? "size-8" : "size-9"} shrink-0 rounded-full grid place-items-center border border-line hover:border-line-strong hover:bg-fg/5 transition-all active:scale-90`}
      >
        <PlayMark className="w-[18px]" />
      </button>
      {open && <VideoDialog e={e} onClose={() => setOpen(false)} />}
    </>
  );
}

function VideoDialog({ e, onClose }: { e: SportEvent; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const videos = e.videos ?? [];
  return (
    <dialog
      ref={ref}
      aria-labelledby={`v-${e.id}`}
      onClose={onClose}
      onClick={(ev) => {
        ev.stopPropagation();
        if (ev.target === ev.currentTarget) ref.current?.close();
      }}
      className="sheet fixed inset-x-0 bottom-0 top-auto m-0 mt-auto w-full max-w-none max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-line-strong bg-navy-900 text-fg p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:inset-0 sm:m-auto sm:max-w-2xl sm:rounded-3xl sm:h-fit backdrop:bg-black/70"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className="tag text-gold-tx">Rivedi</p>
          <h3 id={`v-${e.id}`} className="font-display font-black text-lg leading-snug mt-0.5">{e.title}</h3>
        </div>
        <button type="button" onClick={() => ref.current?.close()} className="shrink-0 text-sm text-muted hover:text-fg rounded-full border border-line px-3.5 py-1.5">Chiudi</button>
      </div>
      <div className="space-y-5">
        {videos.map((v, i) => <VideoPlayer key={v.id} v={v} autoFocus={i === 0} />)}
      </div>
    </dialog>
  );
}
