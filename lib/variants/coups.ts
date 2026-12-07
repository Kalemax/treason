// Sealed Coups and Costly Coups (lib/variant.ts): dearer Coups that are never out of reach.
//
// Each player is dealt Coup seals at the start of a game: one each in Sealed Coups, none in
// Costly Coups. A Coup made with a seal costs the classic 7 and breaks the seal; once a player's
// seals are gone every Coup costs 10. Seals are public and never come back during a game. The
// forced Coup at MUST_COUP_AT (10) is unchanged and always affordable, so a kill is never out of
// reach and the game cannot gridlock.
//
// Measured with `npx tsx scripts/sim.ts N variant=<id> only=self` (share of cards lost to a Coup,
// bots only): base game ~36%, Sealed Coups ~30%, Costly Coups ~6-13%, where Assassination's share
// doubles (~11% to ~24%). `seals=N` deals another number of seals to try other settings.
//
// Games of any other variant have no seal rule: players carry no `seals` and every Coup costs
// the base price. Everything here is safe to import on the client.
import { ACTIONS } from "../roles";
import type { VariantId } from "../variant";

/** A Coup with a seal (and every Coup in a game without the seal rule). */
export const SEALED_COUP_COST = ACTIONS.coup.cost;
/** A Coup without a seal. */
export const UNSEALED_COUP_COST = 10;

const SEALS_DEALT: Partial<Record<VariantId, number>> = { "sealed-coups": 1, "costly-coups": 0 };

/** Coup seals each player is dealt in this game, or null if it has no seal rule. */
export function sealsDealt(g: { variant?: string }): number | null {
  return SEALS_DEALT[g.variant as VariantId] ?? null;
}

/** True in Sealed Coups and Costly Coups. */
export function hasSealRule(g: { variant?: string }): boolean {
  return sealsDealt(g) !== null;
}

/** A player's unbroken seals. Missing (an old save, or a game with no seal rule) = none. */
export function sealsOf(p: unknown): number {
  const n = (p as { seals?: unknown } | null | undefined)?.seals;
  return typeof n === "number" ? n : 0;
}

/**
 * What a Coup costs `p` in game `g`: 7 with a seal left, 10 without; the base price in games
 * with no seal rule. With no player given, the price at the start of a game.
 */
export function coupCost(g: { variant?: string }, p?: unknown): number {
  const dealt = sealsDealt(g);
  if (dealt === null) return ACTIONS.coup.cost;
  return (p === undefined ? dealt : sealsOf(p)) > 0 ? SEALED_COUP_COST : UNSEALED_COUP_COST;
}

/** Deals `p` this game's seals at the start of a game (and clears them where there are none). */
export function dealSeals(g: { variant?: string }, p: { seals?: number }): void {
  const n = sealsDealt(g);
  if (n === null) delete p.seals;
  else p.seals = n;
}

/** Breaks one of `p`'s seals as they launch a Coup, if they have one. True if a seal broke. */
export function breakSeal(g: { variant?: string }, p: { seals?: number }): boolean {
  if (!hasSealRule(g) || sealsOf(p) <= 0) return false;
  p.seals = sealsOf(p) - 1;
  return true;
}

// ---------- what the screens say ----------

/** The Coup tile's one-liner in the action picker, or null for the usual text. */
export function coupEffect(g: { variant?: string }, me: unknown): string | null {
  const dealt = sealsDealt(g);
  if (!dealt) return null;
  return sealsOf(me) > 0 ? "Uses your seal" : `No seal: costs ${UNSEALED_COUP_COST}`;
}

/** The Coup row's badge and price in the reference chart; empty for the usual ones. */
export function coupEntry(g: { variant?: string }): { badge?: string; cost?: string } {
  const dealt = sealsDealt(g);
  if (dealt === null) return {};
  if (dealt > 0)
    return { badge: `${SEALED_COUP_COST}`, cost: `Pay ${SEALED_COUP_COST} with your seal, ${UNSEALED_COUP_COST} without` };
  return { badge: `${UNSEALED_COUP_COST}`, cost: `Pay ${UNSEALED_COUP_COST}` };
}
