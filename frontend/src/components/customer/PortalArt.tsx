/* Decorative, purely presentational artwork for the customer portal.
   All pieces are inline SVG so they scale crisply, cost no network
   requests and are hidden from assistive tech (aria-hidden). */

type ArtProps = { className?: string };

/* ── Spa still-life for the welcome banner ──────────────────────────
   Face line-art, amber serum bottle, lit candle, pink lily, rolled
   towels and leaves. A left-to-right mask fades it into the banner
   gradient so text on the left always stays readable. */
export const SpaIllustration = ({ className }: ArtProps) => (
  <svg
    viewBox="0 0 560 260"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMaxYMax meet"
  >
    <defs>
      <linearGradient id="np-fade" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.22" stopColor="#fff" stopOpacity="1" />
      </linearGradient>
      <mask id="np-fade-mask">
        <rect width="560" height="260" fill="url(#np-fade)" />
      </mask>
      <linearGradient id="np-amber" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#F6B66B" />
        <stop offset="0.55" stopColor="#C46A1C" />
        <stop offset="1" stopColor="#7A3A0C" />
      </linearGradient>
      <linearGradient id="np-glass" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#FFF4E6" stopOpacity="0.95" />
        <stop offset="1" stopColor="#F6D3B0" stopOpacity="0.95" />
      </linearGradient>
      <radialGradient id="np-flame" cx="0.5" cy="0.7" r="0.6">
        <stop offset="0" stopColor="#FFF7D6" />
        <stop offset="0.6" stopColor="#FDBA4D" />
        <stop offset="1" stopColor="#F97316" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="np-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFE7B0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFE7B0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="np-petal" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#FFF1F6" />
        <stop offset="0.55" stopColor="#FBB6CE" />
        <stop offset="1" stopColor="#EC4899" />
      </linearGradient>
      <linearGradient id="np-towel" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#F3E7EA" />
      </linearGradient>
      <linearGradient id="np-leaf" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#7FB77E" />
        <stop offset="1" stopColor="#3E7A4E" />
      </linearGradient>
    </defs>

    <g mask="url(#np-fade-mask)">
      {/* Face line-art */}
      <g
        fill="none"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M150 34c-34 4-56 34-52 70 3 26 17 44 30 58 9 10 10 24 4 40" />
        <path d="M150 34c22-2 40 10 46 30 2 8 1 14 6 20l10 12c2 3 0 6-3 7l-7 2 3 8-6 4 3 9c1 6-5 10-12 9l-14-2c-6 0-9 5-8 12l3 22" />
        <path d="M118 52c10-12 30-18 46-12" />
        <path d="M110 70c12-16 36-24 58-16" />
        <path d="M176 90c4 2 9 2 13 0" />
      </g>

      {/* Leaves behind the products */}
      <path d="M262 214c-6-40 14-74 52-88-4 40-22 70-52 88z" fill="url(#np-leaf)" />
      <path d="M262 214c10-30 28-54 50-86" stroke="#2F5E3C" strokeWidth="1.4" fill="none" opacity="0.6" />
      <path d="M520 150c-30-8-58 4-72 30 30 8 56-2 72-30z" fill="url(#np-leaf)" />
      <path d="M500 104c-22 4-38 22-40 44 22-4 38-20 40-44z" fill="url(#np-leaf)" opacity="0.9" />

      {/* Rolled towels */}
      <g>
        <rect x="372" y="196" width="178" height="44" rx="22" fill="url(#np-towel)" />
        <ellipse cx="394" cy="218" rx="20" ry="22" fill="#F7EEF0" />
        <path d="M394 200c-10 0-16 8-16 18s6 18 16 18" stroke="#E6D3D8" strokeWidth="2" fill="none" />
        <rect x="392" y="158" width="150" height="42" rx="21" fill="url(#np-towel)" />
        <ellipse cx="413" cy="179" rx="19" ry="21" fill="#F7EEF0" />
        <path d="M413 162c-9 0-15 7-15 17s6 17 15 17" stroke="#E6D3D8" strokeWidth="2" fill="none" />
        <rect x="372" y="236" width="178" height="5" rx="2.5" fill="#000" opacity="0.06" />
      </g>

      {/* Serum bottle with pump */}
      <g>
        <rect x="300" y="44" width="30" height="10" rx="3" fill="#2B1A12" />
        <rect x="324" y="46" width="22" height="6" rx="3" fill="#2B1A12" />
        <rect x="307" y="54" width="16" height="22" rx="2" fill="#3A2418" />
        <rect x="296" y="74" width="38" height="12" rx="4" fill="#3A2418" />
        <rect x="282" y="84" width="66" height="152" rx="16" fill="url(#np-amber)" />
        <rect x="290" y="96" width="10" height="120" rx="5" fill="#fff" opacity="0.28" />
        <rect x="296" y="136" width="38" height="44" rx="6" fill="#FFF7EE" opacity="0.85" />
        <rect x="303" y="148" width="24" height="3" rx="1.5" fill="#C46A1C" opacity="0.7" />
        <rect x="306" y="157" width="18" height="2.5" rx="1.25" fill="#C46A1C" opacity="0.5" />
      </g>

      {/* Candle in glass */}
      <g>
        <circle cx="246" cy="168" r="34" fill="url(#np-glow)" />
        <path d="M244 160c-6 8-6 16 2 20 8-4 8-12 2-20l-2-6z" fill="url(#np-flame)" />
        <rect x="244.5" y="178" width="3" height="10" rx="1.5" fill="#3A2418" />
        <rect x="214" y="186" width="64" height="54" rx="10" fill="url(#np-glass)" />
        <path d="M222 206c8 6 16 6 24 0s16-6 24 0" stroke="#E7B98F" strokeWidth="1.6" fill="none" />
        <path d="M222 220c8 6 16 6 24 0s16-6 24 0" stroke="#E7B98F" strokeWidth="1.6" fill="none" />
        <rect x="220" y="190" width="8" height="44" rx="4" fill="#fff" opacity="0.4" />
      </g>

      {/* Pink lily */}
      <g transform="translate(446 112)">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            d="M0 0C10-14 12-38 0-58-12-38-10-14 0 0z"
            fill="url(#np-petal)"
            stroke="#F9A8D4"
            strokeWidth="0.8"
            transform={`rotate(${deg})`}
          />
        ))}
        {[20, 80, 140, 200, 260, 320].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <line x1="0" y1="0" x2="0" y2="-26" stroke="#BE185D" strokeWidth="1.4" />
            <ellipse cx="0" cy="-27" rx="2.4" ry="4" fill="#B45309" />
          </g>
        ))}
        <circle r="6" fill="#FDE68A" />
      </g>

      {/* Tiny sparkles */}
      <g fill="#fff" opacity="0.85">
        <path d="M360 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        <path d="M520 60l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path d="M210 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity="0.7" />
      </g>
    </g>
  </svg>
);

/* ── Soft floral sprig used as a corner decoration ─────────────────── */
export const LeafSprig = ({ className }: ArtProps) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
    <g fill="currentColor">
      <path d="M18 116C30 84 52 56 92 30" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d="M40 86c-16-4-26-16-26-32 16 4 26 16 26 32z" />
      <path d="M52 70c-4-16 2-30 16-38 4 16-2 30-16 38z" />
      <path d="M58 74c14-8 30-6 40 6-14 8-30 6-40-6z" />
      <path d="M72 50c-2-14 6-26 18-30 2 14-6 26-18 30z" />
      <path d="M78 54c12-6 26-2 32 8-12 6-26 2-32-8z" />
      <path d="M30 100c-14 0-24-8-28-20 14 0 24 8 28 20z" />
    </g>
  </svg>
);

/* ── Pink calendar with check badge for empty states ───────────────── */
export const CalendarIllustration = ({ className }: ArtProps) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="np-cal-head" x1="0" x2="1">
        <stop offset="0" stopColor="#E91E63" />
        <stop offset="1" stopColor="#F472B6" />
      </linearGradient>
      <linearGradient id="np-cal-badge" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#E91E63" />
        <stop offset="1" stopColor="#F97316" />
      </linearGradient>
    </defs>
    <rect x="10" y="16" width="66" height="62" rx="10" fill="#fff" stroke="#F9C6D7" strokeWidth="2" />
    <path d="M10 26a10 10 0 0 1 10-10h46a10 10 0 0 1 10 10v8H10z" fill="url(#np-cal-head)" />
    <rect x="24" y="8" width="6" height="16" rx="3" fill="#BE185D" />
    <rect x="56" y="8" width="6" height="16" rx="3" fill="#BE185D" />
    <g fill="#FBCFE0">
      <rect x="20" y="42" width="12" height="8" rx="2" />
      <rect x="37" y="42" width="12" height="8" rx="2" />
      <rect x="54" y="42" width="12" height="8" rx="2" />
      <rect x="20" y="56" width="12" height="8" rx="2" />
      <rect x="37" y="56" width="12" height="8" rx="2" />
    </g>
    <circle cx="70" cy="70" r="16" fill="url(#np-cal-badge)" stroke="#fff" strokeWidth="3" />
    <path d="M63 70l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
