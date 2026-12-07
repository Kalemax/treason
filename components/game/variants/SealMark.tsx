"use client";
// Sealed Coups / Costly Coups (lib/variants/coups.ts): the Coup seal beside a player's purse.
import { useId } from "react";
import { Coins } from "@/components/Coins";
import { costOf } from "@/lib/rules";
import { SEALED_COUP_COST, UNSEALED_COUP_COST, hasSealRule, sealsDealt, sealsOf } from "@/lib/variants/coups";
import type { PublicPlayer } from "@/lib/view";

/**
 * A player's Coup seal: a red wax seal while they have one (their next Coup costs 7), a cracked
 * grey one once it is spent (Coups cost 10). Shows nothing in a game that deals no seals and for
 * a player who never had one.
 */
export function SealMark({
  seals,
  dealt,
  size = 18,
  mine = false,
}: {
  seals: number;
  /** Seals dealt per player this game (sealsDealt(view)). */
  dealt: number;
  size?: number;
  mine?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  if (seals <= 0 && dealt <= 0) return null;
  const whole = seals > 0;
  const label = whole
    ? `${seals > 1 ? `${seals} Coup seals` : "Coup seal"}: ${mine ? "your" : "their"} next Coup costs ${SEALED_COUP_COST}`
    : `Seal broken: ${mine ? "your" : "their"} Coups cost ${UNSEALED_COUP_COST}`;
  return (
    <span className={`seal-mark${whole ? "" : " broken"}`} title={label} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <defs>
          <radialGradient id={`wax${id}`} cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor={whole ? "#e0574b" : "#c9bcc2"} />
            <stop offset="0.6" stopColor={whole ? "#a51f2c" : "#8a7d84"} />
            <stop offset="1" stopColor={whole ? "#5f0d17" : "#574c52"} />
          </radialGradient>
        </defs>
        {whole ? (
          <>
            {/* the poured rim, then the stamped face with a small crown */}
            <path
              d="M12 1.6c1.3 0 1.9 1.1 3 1.4s2.3-.3 3.2.5.4 2 .9 3 1.6 1.6 1.6 2.9-1 1.8-1.2 3 .7 2.2 0 3.2-2 .9-2.9 1.6-1.1 1.9-2.3 2.3-2.1-.5-3.3-.5-2.2 1-3.3.5-1.3-1.7-2.3-2.3-2.3-.6-2.9-1.6.2-2.1 0-3.2-1.2-1.7-1.2-3 1.2-1.9 1.6-2.9.1-2.3.9-3 2.1-.3 3.2-.5 1.7-1.4 3-1.4Z"
              fill={`url(#wax${id})`}
              stroke="#4a0a12"
              strokeWidth="0.6"
            />
            <circle cx="12" cy="12" r="6.2" fill="none" stroke="#f08a7e" strokeOpacity="0.55" strokeWidth="0.9" />
            <path d="M8.4 14.6 8 9.6l2.2 2 1.8-3.1 1.8 3.1 2.2-2-.4 5Z" fill="#f3b0a6" fillOpacity="0.75" />
          </>
        ) : (
          <>
            {/* two halves pulled apart along a crack */}
            <path d="M11.2 2.2c-1.2.1-1.8 1-2.8 1.3s-2.2-.2-3 .6-.4 2-.9 2.9S3 8.6 3 9.8s1 1.8 1.2 3-.6 2.1 0 3.1 1.9.9 2.8 1.6 1 1.8 2.2 2.3l1.2-4.4-1.8-2.9 2.3-3.3-1.4-3.3Z" fill={`url(#wax${id})`} />
            <path d="M13.4 2.4c1 .3 1.6 1 2.6 1.2s2.2-.2 3 .6.4 2 .9 2.9 1.5 1.5 1.5 2.7-1 1.8-1.2 3 .6 2.1 0 3.1-1.9.9-2.8 1.6-1 1.8-2.2 2.2-1.9-.4-3-.4l1.5-4.6-1.7-2.7 2.3-3.4Z" fill={`url(#wax${id})`} transform="translate(0.8 0.4)" />
          </>
        )}
      </svg>
    </span>
  );
}

/**
 * A player's treasury. In Sealed / Costly Coups the purse glows at that player's own Coup price
 * and carries their seal; in every other game it is the plain Coins pile.
 */
export function SealedPurse({
  p,
  variant,
  size,
  mine = false,
}: {
  p: PublicPlayer;
  variant?: string;
  size: "sm" | "lg";
  mine?: boolean;
}) {
  const g = { variant };
  if (!hasSealRule(g)) return <Coins n={p.coins} size={size} />;
  return (
    <div className={`seal-purse seal-purse-${size}`}>
      <Coins n={p.coins} size={size} coupAt={costOf(g, "coup", p)} />
      {p.alive && <SealMark seals={sealsOf(p)} dealt={sealsDealt(g) ?? 0} size={size === "lg" ? 28 : 22} mine={mine} />}
    </div>
  );
}
