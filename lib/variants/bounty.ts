// The Bounty variant (lib/variant.ts "bounty"): exposing a bluff pays the challenger, and every
// seat shows the characters that player has claimed since their hand last changed. This file
// holds the pure parts, safe for client and server alike; the engine (lib/engine.ts), the view
// (lib/view.ts) and the bots (lib/bots.ts) call into it.
import { ALL_ROLES, type Role } from "../roles";
import { plays } from "../variant";
import type { Dossier } from "../dossier";

/**
 * Paid to whoever exposes a bluff (the challenged player cannot prove the claim, for an action
 * or a block): taken from the liar's purse as far as it goes, the Treasury making up the rest.
 */
export const CHALLENGE_BOUNTY = 3;

/** The bounty an exposed bluff pays in this game: CHALLENGE_BOUNTY in Bounty games, else 0. */
export function bountyFor(g: { variant?: string } | null | undefined): number {
  return plays(g, "bounty") ? CHALLENGE_BOUNTY : 0;
}

/** How a bounty is paid by a liar holding `liarCoins`: their purse first, the Treasury the rest. */
export function bountySplit(bounty: number, liarCoins: number): { fromLiar: number; fromTreasury: number } {
  const fromLiar = Math.min(bounty, Math.max(0, liarCoins));
  return { fromLiar, fromTreasury: bounty - fromLiar };
}

/** The log line for a bounty. Its wording is parsed by the sim and the herald; keep them in step. */
export function bountyText(challenger: string, liar: string, fromLiar: number, fromTreasury: number): string {
  const total = fromLiar + fromTreasury;
  if (!fromTreasury) return `${challenger} collects a bounty of ${total} from ${liar}.`;
  if (!fromLiar) return `${challenger} collects a bounty of ${total} from the Treasury (${liar} has no coins).`;
  return `${challenger} collects a bounty of ${total} (${fromLiar} from ${liar}, ${fromTreasury} from the Treasury).`;
}

/** Matches bountyText(): total, then the liar's share if split, or "the Treasury (" if none. */
export const BOUNTY_RE = /collects a bounty of (\d+)(?: \((\d+) from .*, \d+ from the Treasury\)| from (the Treasury \()?)/;

// ---------------------------------------------------------------- claims on show

/**
 * One entry of a seat's "claimed" row: a claim that stood unchallenged since the player's hand
 * last changed, and how many times it was made. A claim names one character (an action, or a
 * block only one character can make), or several at once: a block of a Steal claims "Corsair or
 * Envoy" without saying which, and is shown as that one claim, "Corsair/Envoy".
 */
export interface ShownClaim {
  /** In character order (ALL_ROLES). */
  roles: Role[];
  times: number;
}

const roleOrder = (r: Role) => ALL_ROLES.indexOf(r);

/** The key a several-character claim is kept under in a dossier (lib/dossier.ts `stoodAny`). */
export function anyKey(roles: Role[]): string {
  return [...roles].sort((a, b) => roleOrder(a) - roleOrder(b)).join("/");
}

/**
 * A seat's claimed row, from the public table memory: claims of one character first, then the
 * either-or ones. An either-or claim narrowed to one character (caught lacking the other) counts
 * as a claim of that one.
 */
export function claimsOnShow(d: Pick<Dossier, "stood" | "stoodAny"> | undefined): ShownClaim[] {
  if (!d) return [];
  const times: Record<string, number> = {};
  for (const r of ALL_ROLES) if ((d.stood[r] ?? 0) > 0) times[r] = d.stood[r]!;
  for (const [k, n] of Object.entries(d.stoodAny ?? {})) {
    const key = anyKey(k.split("/") as Role[]);
    if (n > 0) times[key] = (times[key] ?? 0) + n;
  }
  return Object.entries(times)
    .map(([k, n]) => ({ roles: k.split("/") as Role[], times: n }))
    .sort((a, b) => a.roles.length - b.roles.length || roleOrder(a.roles[0]) - roleOrder(b.roles[0]));
}

/**
 * The fewest characters that could back every claim in the row (a "Corsair/Envoy" block is
 * covered by a Corsair the player also claimed). More than they hold face-down cards means at
 * least one of those claims was a lie.
 */
export function charactersNeeded(claims: ShownClaim[]): number {
  if (!claims.length) return 0;
  const roles = ALL_ROLES.filter((r) => claims.some((c) => c.roles.includes(r)));
  let best = roles.length;
  // At most five characters: try every subset.
  for (let mask = 0; mask < 1 << roles.length; mask++) {
    const held = roles.filter((_, i) => mask & (1 << i));
    if (held.length >= best) continue;
    if (claims.every((c) => c.roles.some((r) => held.includes(r)))) best = held.length;
  }
  return best;
}

// ---------------------------------------------------------------- bots

/**
 * Where the bots' judgement differs in Bounty games (lib/bots.ts). Tables call more, since a
 * right call pays, and bots bluff blocks less, since a caught one pays the caller: so the assumed
 * call rates go up and claims are trusted more, keeping the sim's calibration near the diagonal.
 */
export const BOUNTY_BOTS = {
  /** Replaces TUNE.callRate / TUNE.blockCallRate. */
  callRate: { 2: 0.15, 3: 0.09, more: 0.05 },
  blockCallRate: 0.24,
  /** Added to every ACTION_TRUST / BLOCK_TRUST entry (log-odds). */
  actionTrust: 0.1,
  blockTrust: 0.4,
};
