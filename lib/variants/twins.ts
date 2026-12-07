// Twins (variant "twins"): a player with two face-down cards may claim to hold a pair, two of the
// same character, for a stronger power. A pair claim is challenged like any claim and is proven
// only by showing both cards; failing that, the claimant loses one card, as for any claim.
//
//   Two Magnates   Windfall        take 5 coins; cannot be blocked
//   Two Shades     Ambush          pay 3, target loses a card; cannot be blocked
//   Two Corsairs   Plunder         take up to 4 coins from a player; blocked like Steal
//   Two Envoys     Grand Exchange  draw 4 from the Court, keep as many as you hold
//   Two Wardens    Bulwark         a block: stops a Coup aimed at you (the 7 coins stay spent)
//
// The pair actions live in lib/roles.ts (ACTIONS, with `pair: true`); the hooks in lib/rules.ts
// put them in play, and make a Coup blockable by its target, only in games of this variant.
// This file holds what the engine, the bots and the screens share; it is safe on the client.
import { ACTIONS, ROLES, type ActionType, type Role } from "../roles";
import { plays } from "../variant";

/** Anything that knows its variant: a Game on the server, a GameView on the client. */
type Subject = { variant?: string } | null | undefined;

export function playsTwins(g: Subject): boolean {
  return plays(g, "twins");
}

/** The four pair actions, in the order they are offered. */
export const PAIR_ACTIONS: ActionType[] = ["windfall", "ambush", "plunder", "grandExchange"];

/** Whether `action` is a pair claim (two of its character). */
export function isPairAction(action: ActionType): boolean {
  return !!ACTIONS[action].pair;
}

/** What two of each character allows: the power's name and one short line. */
export const PAIR_POWERS: Partial<Record<Role, { name: string; text: string }>> = {
  magnate: { name: "Windfall", text: "take 5 coins" },
  shade: { name: "Ambush", text: "pay 3, target loses a card, no block" },
  corsair: { name: "Plunder", text: "take up to 4, blocked like Steal" },
  envoy: { name: "Grand Exchange", text: "draw 4, keep 2" },
  warden: { name: "Bulwark", text: "block a Coup aimed at you" },
};

/** A character's pair power as its card states it: "Two Magnates, Windfall: take 5 coins." */
export const PAIR_CARD_TEXT: Partial<Record<Role, string>> = {
  magnate: "Two Magnates, Windfall: take 5 coins.",
  shade: "Two Shades, Ambush: as Assassinate, but it cannot be blocked.",
  corsair: "Two Corsairs, Plunder: take up to 4 coins from a player.",
  envoy: "Two Envoys, Grand Exchange: draw 4 from the Court, return 4.",
  warden: "Two Wardens, Bulwark: block a Coup aimed at you.",
};

/** Coins taken from the Treasury, coins taken from a player, cards drawn from the Court. */
export const TAKE_AMOUNT: Partial<Record<ActionType, number>> = { tax: 3, windfall: 5 };
export const STEAL_AMOUNT: Partial<Record<ActionType, number>> = { steal: 2, plunder: 4 };
export const EXCHANGE_DRAW: Partial<Record<ActionType, number>> = { exchange: 2, grandExchange: 4 };

/** The pair block. */
export const BULWARK = "Bulwark";

/**
 * If blocking `action` in this game takes a pair (and so two face-down cards), the block's name.
 * Only the Coup, in Twins: its target may claim two Wardens. Such a block still claims every
 * character that can make it (Block.anyOf), two of any one of them; for Bulwark that is Wardens.
 */
export function pairBlockOf(g: Subject, action: ActionType): string | undefined {
  return action === "coup" && playsTwins(g) ? BULWARK : undefined;
}

/** A pair claim as it is spoken: "two Magnates", or "two Corsairs or two Envoys". */
export function pairName(roles: Role | Role[]): string {
  const names = (Array.isArray(roles) ? roles : [roles]).map((r) => `two ${ROLES[r].name}s`);
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/** "Two Magnates", for headings. */
export function pairTitle(role: Role): string {
  return `Two ${ROLES[role].name}s`;
}

/**
 * The cards that prove a pair claim of any of `roles`: two face-down copies of one of them, or
 * none if the hand holds no such pair.
 */
export function pairProof<C extends { role: Role | null; revealed: boolean }>(cards: C[], roles: Role[]): C[] {
  for (const r of roles) {
    const copies = cards.filter((c) => !c.revealed && c.role === r);
    if (copies.length >= 2) return copies.slice(0, 2);
  }
  return [];
}
