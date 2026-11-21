import { useId } from "react";

// Colours mirror the theme tokens in app/styles/theme.css (SVG paint attributes cannot read
// CSS custom properties, so they are restated here). Lacquer is a darkened --room-lo.
const GOLD_HI = "#f3d584"; // --gold-2
const GOLD = "#d8b04f"; // --gold
const GOLD_LO = "#8f6a1c"; // --gold-3
const GOLD_DEEP = "#4a3410";
const LACQUER = "#12060b";
const LACQUER_HI = "#2a0d19";
const WINE = "#3f1526"; // --room
const RUBY = "#c0263a";
const STEEL_LO = "#77716b";
const STEEL_EDGE = "#3b3632";
const RUBY_HI = "#ff8a8a";

/** One crown pierced by a dagger, drawn for the top half. The bottom half is this rotated 180deg. */
function CrownAndDagger({ p }: { p: string }) {
  const brass = `url(#${p}brass)`;
  const steel = `url(#${p}steel)`;
  return (
    <g>
      {/* crown points (behind the blade) */}
      <path
        d="M73 110 L66 80 L84 95 L100 66 L116 95 L134 80 L127 110 Z"
        fill={brass}
        stroke={GOLD_DEEP}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M100 74 L100 104 M84 99 L80 106 M116 99 L120 106" stroke={GOLD_DEEP} strokeWidth="1" opacity="0.55" />
      <circle cx="66" cy="78" r="4" fill={brass} stroke={GOLD_DEEP} strokeWidth="1.2" />
      <circle cx="134" cy="78" r="4" fill={brass} stroke={GOLD_DEEP} strokeWidth="1.2" />
      <circle cx="100" cy="63" r="4.6" fill={brass} stroke={GOLD_DEEP} strokeWidth="1.2" />
      <path d="M97.5 61.5 a2.6 2.6 0 0 1 3.6 -1.2" stroke={GOLD_HI} strokeWidth="1.1" fill="none" strokeLinecap="round" />

      {/* the dagger, driven down-right through the crown */}
      <g transform="translate(80 62) rotate(-30)">
        {/* blade */}
        {/* blade: tapers to a point that comes out past the crown band */}
        <path d="M0 4 L-6 4 L-5 58 L0 83 Z" fill={steel} />
        <path d="M0 4 L6 4 L5 58 L0 83 Z" fill={STEEL_LO} />
        <path d="M-6 4 L-5 58 L0 83 L5 58 L6 4 Z" fill="none" stroke={STEEL_EDGE} strokeWidth="1.1" strokeLinejoin="miter" />
        <path d="M-4.7 7 L-3.9 58 L-0.5 76" fill="none" stroke="#ffffff" strokeWidth="0.9" opacity="0.9" />
        <path d="M0 6 L0 60" stroke={STEEL_EDGE} strokeWidth="0.8" opacity="0.8" />
        {/* grip */}
        <rect x="-3.2" y="-19" width="6.4" height="17" rx="1.6" fill={LACQUER} stroke={GOLD} strokeWidth="1" />
        <path d="M-3 -15 L3 -13 M-3 -10 L3 -8 M-3 -5 L3 -3" stroke={GOLD} strokeWidth="0.9" />
        {/* crossguard */}
        <path
          d="M-19 -2 Q-12 -4 0 -3 Q12 -4 19 -2 L19 3 Q12 2 0 4 Q-12 2 -19 3 Z"
          fill={brass}
          stroke={GOLD_DEEP}
          strokeWidth="1.1"
        />
        <circle cx="-20" cy="0.5" r="3.4" fill={brass} stroke={GOLD_DEEP} strokeWidth="1" />
        <circle cx="20" cy="0.5" r="3.4" fill={brass} stroke={GOLD_DEEP} strokeWidth="1" />
        {/* pommel with a ruby */}
        <circle cx="0" cy="-24" r="5.6" fill={brass} stroke={GOLD_DEEP} strokeWidth="1.1" />
        <circle cx="0" cy="-24" r="2.6" fill={`url(#${p}ruby)`} />
      </g>

      {/* crown band (in front of the blade, so the blade runs through it) */}
      <rect x="70" y="106" width="60" height="13" rx="2.5" fill={brass} stroke={GOLD_DEEP} strokeWidth="1.4" />
      <path d="M73 108.6 L127 108.6" stroke={GOLD_HI} strokeWidth="1" opacity="0.8" />
      <circle cx="84" cy="112.5" r="2.6" fill={`url(#${p}ruby)`} stroke={GOLD_DEEP} strokeWidth="0.7" />
      <path d="M100 109 L103.5 112.5 L100 116 L96.5 112.5 Z" fill={LACQUER} stroke={GOLD_DEEP} strokeWidth="0.7" />
      <circle cx="116" cy="112.5" r="2.6" fill={`url(#${p}ruby)`} stroke={GOLD_DEEP} strokeWidth="0.7" />
    </g>
  );
}

/** A corner flourish for the top-left corner of the field; the others are mirror images. */
function Corner({ p }: { p: string }) {
  return (
    <g strokeLinecap="round">
      <path d="M23 50 Q23 23 50 23" fill="none" stroke={`url(#${p}brass)`} strokeWidth="2.2" />
      <path d="M29 56 Q31 31 56 29" fill="none" stroke={GOLD} strokeWidth="0.9" strokeOpacity="0.75" />
      <path d="M22 22 L34 28 L41 41 L28 34 Z" fill={`url(#${p}brass)`} stroke={GOLD_DEEP} strokeWidth="0.6" />
      <circle cx="44" cy="44" r="2.2" fill={GOLD} />
      <circle cx="50" cy="23" r="1.6" fill={GOLD} />
      <circle cx="23" cy="50" r="1.6" fill={GOLD} />
    </g>
  );
}

/** The back of every card. Fills the width of its parent (aspect 5:7). */
export function CardBack() {
  const p = useId().replace(/:/g, "") + "cb-";
  const rot = "rotate(180 100 140)";
  return (
    <svg viewBox="0 0 200 280" className="cardback" role="img" aria-label="Face-down card">
      <defs>
        <linearGradient id={`${p}brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={GOLD_HI} />
          <stop offset="0.45" stopColor={GOLD} />
          <stop offset="1" stopColor={GOLD_LO} />
        </linearGradient>
        <linearGradient id={`${p}rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={GOLD_HI} />
          <stop offset="0.3" stopColor={GOLD} />
          <stop offset="0.55" stopColor={GOLD_LO} />
          <stop offset="0.75" stopColor={GOLD} />
          <stop offset="1" stopColor={GOLD_HI} />
        </linearGradient>
        <linearGradient id={`${p}steel`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f7f3ec" />
          <stop offset="1" stopColor="#c9c3ba" />
        </linearGradient>
        <radialGradient id={`${p}ruby`} cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor={RUBY_HI} />
          <stop offset="0.45" stopColor={RUBY} />
          <stop offset="1" stopColor="#4a0812" />
        </radialGradient>
        <radialGradient id={`${p}field`} cx="0.5" cy="0.5" r="0.62">
          <stop offset="0.55" stopColor={WINE} />
          <stop offset="1" stopColor={LACQUER_HI} />
        </radialGradient>
        <radialGradient id={`${p}well`} cx="0.5" cy="0.5" r="0.55">
          <stop offset="0" stopColor={LACQUER_HI} />
          <stop offset="1" stopColor={LACQUER} />
        </radialGradient>
        <clipPath id={`${p}clip`}>
          <ellipse cx="100" cy="140" rx="60" ry="98" />
        </clipPath>
        <pattern id={`${p}lattice`} width="14" height="14" x="100" y="140" patternUnits="userSpaceOnUse">
          <path d="M0 7 L7 0 L14 7 L7 14 Z" fill="none" stroke={GOLD} strokeWidth="0.7" strokeOpacity="0.22" />
          <circle cx="7" cy="7" r="1.1" fill={GOLD} fillOpacity="0.28" />
          <circle cx="0" cy="0" r="0.8" fill={GOLD} fillOpacity="0.2" />
          <circle cx="14" cy="0" r="0.8" fill={GOLD} fillOpacity="0.2" />
          <circle cx="0" cy="14" r="0.8" fill={GOLD} fillOpacity="0.2" />
          <circle cx="14" cy="14" r="0.8" fill={GOLD} fillOpacity="0.2" />
        </pattern>
      </defs>

      {/* brass outer edge, lacquer border band */}
      <rect width="200" height="280" fill={`url(#${p}rim)`} />
      <rect x="4" y="4" width="192" height="272" rx="7" fill={LACQUER} />
      <rect x="8.5" y="8.5" width="183" height="263" rx="4.5" fill="none" stroke={GOLD} strokeWidth="0.8" strokeOpacity="0.6" />

      {/* the field */}
      <rect x="14" y="14" width="172" height="252" rx="3" fill={`url(#${p}field)`} />
      <rect x="14" y="14" width="172" height="252" rx="3" fill={`url(#${p}lattice)`} />
      <rect x="14" y="14" width="172" height="252" rx="3" fill="none" stroke={`url(#${p}brass)`} strokeWidth="2" />
      <rect x="18.5" y="18.5" width="163" height="243" rx="1.5" fill="none" stroke={GOLD} strokeWidth="0.7" strokeOpacity="0.55" />

      {/* corner flourishes */}
      <Corner p={p} />
      <g transform="matrix(-1 0 0 1 200 0)">
        <Corner p={p} />
      </g>
      <g transform={rot}>
        <Corner p={p} />
      </g>
      <g transform="matrix(1 0 0 -1 0 280)">
        <Corner p={p} />
      </g>

      {/* central cartouche */}
      <ellipse cx="100" cy="140" rx="66" ry="104" fill={`url(#${p}well)`} stroke={`url(#${p}brass)`} strokeWidth="3" />
      <g clipPath={`url(#${p}clip)`} fill={GOLD} fillOpacity="0.07">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M97 0 L103 0 L100 140 Z M97 280 L103 280 L100 140 Z" transform={`rotate(${i * 15} 100 140)`} />
        ))}
      </g>
      <ellipse cx="100" cy="140" rx="60" ry="98" fill="none" stroke={GOLD} strokeWidth="0.8" strokeOpacity="0.7" />
      {[0, 90, 180, 270].map((a) => (
        <path
          key={a}
          d="M100 30 L105 36 L100 42 L95 36 Z"
          transform={`rotate(${a} 100 140)${a % 180 ? " translate(0 38) " : ""}`}
          fill={`url(#${p}brass)`}
          stroke={GOLD_DEEP}
          strokeWidth="0.8"
        />
      ))}

      {/* the emblem: crown and dagger, twice, head to foot */}
      <g transform="translate(100 140) scale(0.88) translate(-100 -140)">
        <CrownAndDagger p={p} />
        <g transform={rot}>
          <CrownAndDagger p={p} />
        </g>
        {/* centre rosette between the two crowns */}
        <path d="M56 140 Q66 135 76 140 Q66 145 56 140 Z M144 140 Q134 135 124 140 Q134 145 144 140 Z" fill={`url(#${p}brass)`} stroke={GOLD_DEEP} strokeWidth="0.8" />
        <circle cx="52" cy="140" r="2.2" fill={GOLD} />
        <circle cx="148" cy="140" r="2.2" fill={GOLD} />
        <path d="M100 127 L110 140 L100 153 L90 140 Z" fill={`url(#${p}brass)`} stroke={GOLD_DEEP} strokeWidth="1.2" />
        <circle cx="100" cy="140" r="4.4" fill={`url(#${p}ruby)`} stroke={GOLD_DEEP} strokeWidth="0.6" />
      </g>
    </svg>
  );
}
