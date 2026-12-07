"use client";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { ACTIONS, MUST_COUP_AT } from "@/lib/roles";

/* =====================================================================
   COINS: a single minted coin (Coin), a little pile of coins seen from
   the side (CoinStack) and a player's treasury (Coins) that animates
   whenever the count changes.

   Everything renders correctly through renderToStaticMarkup: the change
   animation only appears after a client-side update, never on mount.
   ===================================================================== */

/** Coins needed to launch a Coup (7; a player's own price in Sealed / Costly Coups) and the count that forces one (10). */
const COUP_COST = ACTIONS.coup.cost;

/** Gradient stop helper: lets stops use theme tokens and color-mix(). */
const stop = (offset: string, color: string, opacity?: number) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
);

const DARK_GOLD = "color-mix(in srgb, var(--gold-3) 62%, black)";
const DEEP_GOLD = "color-mix(in srgb, var(--gold-3) 40%, black)";
const PALE_GOLD = "color-mix(in srgb, var(--gold-2) 55%, white)";

/* ---------- Coin ---------- */

/** The court crown struck on every coin (viewBox 0 0 100 100, centred near 48,48). */
function Crown(props: React.SVGProps<SVGGElement>) {
  return (
    <g {...props}>
      <path d="M30.5 57 27.5 35.5 39 45.5 48 29 57 45.5 68.5 35.5 65.5 57Z" />
      <rect x="30" y="58.5" width="36" height="6.5" rx="1.6" />
      <circle cx="27.3" cy="34" r="3" />
      <circle cx="48" cy="27.2" r="3.3" />
      <circle cx="68.7" cy="34" r="3" />
    </g>
  );
}

/**
 * A single struck gold coin. Sized by the surrounding font-size (1em) unless `size` (px) is given.
 * Fine detail (reeding, beading, emboss) drops away when the coin is small: automatically via a
 * CSS container query, or explicitly with `detail`.
 */
export function Coin({ size, detail = "auto" }: { size?: number; detail?: "auto" | "full" | "simple" }) {
  const uid = useId().replace(/:/g, "");
  const id = (s: string) => `coin-${s}-${uid}`;
  const level = detail === "auto" && size ? (size < 26 ? "simple" : "full") : detail;
  return (
    <span
      className={`coin coin-${level}`}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" focusable="false">
        <defs>
          <radialGradient id={id("shadow")} cx="0.5" cy="0.5" r="0.5">
            {stop("0.72", "black", 0.5)}
            {stop("1", "black", 0)}
          </radialGradient>
          <linearGradient id={id("edge")} x1="0.2" y1="0.2" x2="0.85" y2="0.95">
            {stop("0", "var(--gold-3)")}
            {stop("1", DEEP_GOLD)}
          </linearGradient>
          <linearGradient id={id("rim")} x1="0.15" y1="0.08" x2="0.82" y2="0.95">
            {stop("0", PALE_GOLD)}
            {stop("0.22", "var(--gold-2)")}
            {stop("0.52", "var(--gold)")}
            {stop("0.82", "var(--gold-3)")}
            {stop("1", DARK_GOLD)}
          </linearGradient>
          <radialGradient id={id("field")} cx="0.42" cy="0.38" r="0.68">
            {stop("0", "var(--gold-2)")}
            {stop("0.55", "var(--gold)")}
            {stop("1", "color-mix(in srgb, var(--gold) 55%, var(--gold-3))")}
          </radialGradient>
          {/* A recessed field: shadow on the upper-left lip, light catching the lower-right. */}
          <linearGradient id={id("bevel")} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
            {stop("0", DEEP_GOLD, 0.9)}
            {stop("0.5", "var(--gold-3)", 0.3)}
            {stop("1", PALE_GOLD, 0.9)}
          </linearGradient>
          <linearGradient id={id("device")} x1="0.2" y1="0" x2="0.7" y2="1">
            {stop("0", PALE_GOLD)}
            {stop("0.45", "var(--gold-2)")}
            {stop("1", "var(--gold)")}
          </linearGradient>
          <radialGradient id={id("spec")} cx="0.5" cy="0.5" r="0.5">
            {stop("0", "white", 0.85)}
            {stop("1", "white", 0)}
          </radialGradient>
        </defs>

        {/* soft shadow on the lower right, then the coin's thickness, then the face */}
        <ellipse cx="55" cy="57" rx="45" ry="44" fill={`url(#${id("shadow")})`} />
        <circle cx="50.8" cy="51.8" r="44" fill={`url(#${id("edge")})`} />
        <circle
          className="coin-fine"
          cx="50.8"
          cy="51.8"
          r="42.6"
          fill="none"
          stroke={DEEP_GOLD}
          strokeWidth="3"
          strokeDasharray="0.75 0.65"
          opacity="0.7"
        />
        <circle cx="48" cy="48" r="44" fill={`url(#${id("rim")})`} />
        {/* reeded edge */}
        <circle
          className="coin-fine"
          cx="48"
          cy="48"
          r="42.4"
          fill="none"
          stroke={DEEP_GOLD}
          strokeWidth="3.2"
          strokeDasharray="0.72 0.66"
          opacity="0.45"
        />
        {/* sunken field with a bevelled lip */}
        <circle cx="48" cy="48" r="35.5" fill={`url(#${id("field")})`} />
        <circle cx="48" cy="48" r="35.6" fill="none" stroke={`url(#${id("bevel")})`} strokeWidth="2.2" />
        {/* raised beaded inner ring */}
        <g className="coin-fine">
          <circle
            cx="48.7"
            cy="48.7"
            r="31"
            fill="none"
            stroke={DEEP_GOLD}
            strokeOpacity="0.55"
            strokeWidth="2.4"
            strokeDasharray="0 4.06"
            strokeLinecap="round"
          />
          <circle
            cx="48"
            cy="48"
            r="31"
            fill="none"
            stroke={PALE_GOLD}
            strokeWidth="2.4"
            strokeDasharray="0 4.06"
            strokeLinecap="round"
          />
        </g>
        {/* embossed crown: cast shadow, top-left catch-light, then the relief itself */}
        <Crown className="coin-fine" transform="translate(1.3 1.6)" fill={DEEP_GOLD} opacity="0.75" />
        <Crown className="coin-fine" transform="translate(-0.8 -0.8)" fill={PALE_GOLD} opacity="0.85" />
        <Crown className="coin-device" fill={`url(#${id("device")})`} />
        {/* specular glint on the upper-left rim */}
        <ellipse
          cx="31"
          cy="25"
          rx="17"
          ry="8"
          transform="rotate(-38 31 25)"
          fill={`url(#${id("spec")})`}
          opacity="0.75"
        />
        <path
          className="coin-fine"
          d="M14.5 40A34.5 34.5 0 0 1 40 13.5"
          fill="none"
          stroke="white"
          strokeOpacity="0.55"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/* ---------- CoinStack ---------- */

/** Drawn coins are capped; the numeral carries the exact count. */
export const MAX_DRAWN_COINS = 12;

/**
 * Where each drawn coin sits. The first stack hugs the numeral; once it is full a second rises
 * behind it to the left, then a short third stack sits in front of that. The SVG is cropped to
 * the stacks in use, so a small purse stays small.
 */
const STACKS = [
  { x: 39.5, base: 27, cap: 5 }, // beside the numeral, in front
  { x: 27.5, base: 24.5, cap: 4 }, // behind, to the left
  { x: 16, base: 28, cap: 3 }, // in front, further left
];
const VB_W = 50;
/** Vertical window of the pile: from just above a full stack to just below the front coins. */
const VB_Y = 10;
const VB_H = 26;
const RX = 9.5;
const RY = 3.6;
const T = 2.7; // thickness of one coin

type Slot = { x: number; y: number; stack: number; level: number; tilt: number };

function slots(count: number): Slot[] {
  const out: Slot[] = [];
  let left = Math.min(count, MAX_DRAWN_COINS);
  STACKS.forEach((s, stack) => {
    const k = Math.min(left, s.cap);
    left -= k;
    for (let level = 0; level < k; level++) {
      // A slight, deterministic wobble so stacks look hand-placed, not extruded.
      const jitter = ((stack * 7 + level * 5) % 5) - 2;
      out.push({ x: s.x + jitter * 0.35, y: s.base - level * T, stack, level, tilt: jitter });
    }
  });
  return out;
}

/** Back-to-front paint order: the rear stack first. */
const PAINT_ORDER = [1, 0, 2];

function StackCoin({ s, uid, cls, delay }: { s: Slot; uid: string; cls?: string; delay?: number }) {
  const { x, y } = s;
  const style = delay ? ({ animationDelay: `${delay}ms` } as CSSProperties) : undefined;
  return (
    <g className={cls} style={style}>
      {/* the milled side of the coin */}
      <path
        d={`M${x - RX} ${y}v${T}a${RX} ${RY} 0 0 0 ${2 * RX} 0v${-T}z`}
        fill={`url(#side-${uid})`}
      />
      <path
        d={`M${x - RX} ${y + T}a${RX} ${RY} 0 0 0 ${2 * RX} 0`}
        fill="none"
        stroke={DEEP_GOLD}
        strokeWidth="0.7"
      />
      {/* the face, foreshortened */}
      <ellipse cx={x} cy={y} rx={RX} ry={RY} fill={`url(#top-${uid})`} />
      <ellipse cx={x} cy={y + 0.1} rx={RX * 0.7} ry={RY * 0.62} fill="none" stroke={DARK_GOLD} strokeOpacity="0.55" strokeWidth="0.6" />
      <ellipse cx={x - 2.6} cy={y - 1.2} rx="3.6" ry="0.9" fill="white" opacity="0.45" />
    </g>
  );
}

/**
 * A little pile of coins seen from the side. `from` is the previous count: coins above it drop in,
 * coins between the new count and `from` are drawn leaving.
 */
export function CoinStack({ n, from }: { n: number; from?: number }) {
  const uid = useId().replace(/:/g, "");
  const now = slots(n);
  const before = from === undefined ? now : slots(from);
  const gained = from !== undefined && n > from;
  const lost = from !== undefined && n < from;
  const items: { s: Slot; cls?: string; delay?: number; key: string }[] = [];
  const all = lost ? before : now;
  for (const stack of PAINT_ORDER) {
    for (const [i, s] of all.entries()) {
      if (s.stack !== stack) continue;
      let cls: string | undefined;
      let delay: number | undefined;
      if (gained && i >= before.length) {
        cls = "coin-in";
        delay = (i - before.length) * 70;
      } else if (lost && i >= now.length) {
        cls = "coin-out";
        delay = (before.length - 1 - i) * 55;
      }
      items.push({ s, cls, delay, key: `${i}` });
    }
  }
  // Crop to the stacks in use (at least one), so the pile sits snug against the numeral.
  const used = Math.max(1, ...all.map((s) => s.stack + 1));
  const minX = Math.min(...STACKS.slice(0, used).map((s) => s.x)) - RX - 1.5;
  const vbW = VB_W - minX;
  return (
    <svg
      className="coin-stack"
      viewBox={`${minX} ${VB_Y} ${vbW} ${VB_H}`}
      style={{ "--vb-w": vbW } as CSSProperties}
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`side-${uid}`} x1="0" y1="0" x2="1" y2="0">
          {stop("0", DEEP_GOLD)}
          {stop("0.28", "var(--gold-2)")}
          {stop("0.6", "var(--gold)")}
          {stop("1", DARK_GOLD)}
        </linearGradient>
        <linearGradient id={`top-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
          {stop("0", PALE_GOLD)}
          {stop("0.5", "var(--gold-2)")}
          {stop("1", "var(--gold)")}
        </linearGradient>
        <radialGradient id={`pool-${uid}`} cx="0.5" cy="0.5" r="0.5">
          {stop("0", "black", 0.45)}
          {stop("1", "black", 0)}
        </radialGradient>
      </defs>
      {n === 0 && !lost ? (
        /* an empty purse: just the worn ring where coins usually sit */
        <ellipse
          className="coin-stack-empty"
          cx={STACKS[0].x}
          cy={STACKS[0].base + 1.5}
          rx={RX + 1}
          ry={RY + 0.8}
          fill="none"
          strokeWidth="1"
          strokeDasharray="2 1.6"
        />
      ) : (
        <ellipse
          cx={(minX + VB_W) / 2}
          cy="33.2"
          rx={vbW / 2}
          ry="2.4"
          fill={`url(#pool-${uid})`}
        />
      )}
      {items.map((it) => (
        <StackCoin key={it.key} s={it.s} uid={uid} cls={it.cls} delay={it.delay} />
      ))}
    </svg>
  );
}

/* ---------- Coins (a player's treasury) ---------- */

type Change = { from: number; to: number; id: number };

/**
 * Remembers the previous value of `n` and reports the latest change for ~1.6s. Never reports on
 * first mount, so server and static renders show the plain resting state.
 */
function useCoinChange(n: number): Change | null {
  const [track, setTrack] = useState<{ n: number; change: Change | null; seq: number }>({
    n,
    change: null,
    seq: 0,
  });
  if (track.n !== n) {
    // Derived during render (React's "store the previous value in state" pattern).
    const seq = track.seq + 1;
    setTrack({ n, change: { from: track.n, to: n, id: seq }, seq });
  }
  const id = track.change?.id;
  useEffect(() => {
    if (id === undefined) return;
    const t = setTimeout(() => setTrack((s) => (s.change?.id === id ? { ...s, change: null } : s)), 1600);
    return () => clearTimeout(t);
  }, [id]);
  return track.n === n ? track.change : null;
}

/** A player's treasury: a little pile of coins plus the count. */
export function Coins({
  n,
  size = "md",
  coupAt = COUP_COST,
}: {
  n: number;
  size?: "sm" | "md" | "lg";
  /** What a Coup costs this player (costOf(view, "coup", player)); the purse glows from there. */
  coupAt?: number;
}) {
  const change = useCoinChange(n);
  const delta = change ? change.to - change.from : 0;
  const tier = n >= MUST_COUP_AT ? " coins-must" : n >= coupAt ? " coins-armed" : "";
  const label = `${n} coin${n === 1 ? "" : "s"}${
    n >= MUST_COUP_AT ? ", must launch a Coup" : n >= coupAt ? ", enough for a Coup" : ""
  }`;
  return (
    <div
      className={`coins coins-${size}${n === 0 ? " coins-zero" : ""}${tier}`}
      title={label}
      role="img"
      aria-label={label}
    >
      <CoinStack key={change?.id ?? 0} n={n} from={change?.from} />
      <span
        key={`n${change?.id ?? 0}`}
        className={`coins-n${delta > 0 ? " coins-n-up" : delta < 0 ? " coins-n-down" : ""}`}
      >
        {n}
      </span>
      {change && delta !== 0 && (
        <span key={`d${change.id}`} className={`coins-delta ${delta > 0 ? "gain" : "loss"}`} aria-hidden="true">
          {delta > 0 ? `+${delta}` : `−${-delta}`}
        </span>
      )}
    </div>
  );
}
