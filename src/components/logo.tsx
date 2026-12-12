export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9B1A4E" />
          <stop offset="1" stopColor="#5E0F2F" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#lm-g)" />
      <rect x="96" y="128" width="320" height="288" rx="48" fill="none" stroke="#F4EEE2" strokeWidth="28" />
      <path d="M96 210h320" stroke="#F4EEE2" strokeWidth="28" />
      <path d="M180 92v70M332 92v70" stroke="#F4EEE2" strokeWidth="28" strokeLinecap="round" />
      <path d="M226 236h24l18 44h-24z" fill="#F4EEE2" />
      <path d="M286 236h-24l-18 44h24z" fill="#C9B6BD" />
      <circle cx="256" cy="320" r="56" fill="#D4BC86" />
      <path transform="translate(256 322) scale(0.62)" d="M0-50l14.7 30 33 4.8-23.9 23.3 5.6 32.9L0 25.4l-29.5 15.5 5.6-32.9-23.9-23.3 33-4.8z" fill="#79133C" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="font-display font-black text-[21px] tracking-tight">
        match<span className="text-gold-tx">day</span>
      </span>
    </span>
  );
}
