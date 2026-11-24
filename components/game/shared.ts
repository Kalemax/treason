import type { CSSProperties } from "react";
import type { Move } from "@/lib/engine";
import {
  ACTIONS,
  ANTIDOTE_PRICE,
  blockersOf,
  COLLECT_BASE,
  COLLECT_MAX,
  RANSOM_PRICE,
  ROLES,
  WAYLAY_MAX,
  type ActionType,
  type Role,
} from "@/lib/roles";
import type { GameView } from "@/lib/view";

export type Send = (move: Move) => void;

/** Inline style exposing a character's colours as --role / --role-accent. */
export function roleStyle(r: Role): CSSProperties {
  return { ["--role" as string]: ROLES[r].color, ["--role-accent" as string]: ROLES[r].accent };
}

export function playerName(view: GameView, id?: string | null): string {
  return view.players.find((p) => p.id === id)?.name ?? "?";
}

/** One short line on what each action does (the cost, if any, is shown separately). */
export const ACTION_SHORT: Record<ActionType, string> = {
  income: "Take 1 coin",
  foreignAid: "Take 2 · blockable",
  coup: "Target loses a card",
  tax: "Take 3 coins",
  collect: `Take ${COLLECT_BASE}, +1 per lost card`,
  assassinate: "Target loses a card",
  poison: `Pay ${ANTIDOTE_PRICE} or lose a card`,
  steal: "Take 2 from a player",
  waylay: "Take half their coins",
  exchange: "Swap with the Court",
  masquerade: "Trade a card with a player",
};

/** A fuller line for the reference chart. */
export const ACTION_EFFECT: Record<ActionType, string> = {
  income: "Take 1 coin",
  foreignAid: "Take 2 coins",
  coup: "Target loses an influence",
  tax: "Take 3 coins",
  collect: `Take ${COLLECT_BASE} coins, +1 per lost card on the table (max ${COLLECT_MAX})`,
  assassinate: "Target loses an influence",
  poison: `At their next turn the target pays ${ANTIDOTE_PRICE} or loses an influence`,
  steal: "Take 2 coins from a player",
  waylay: `Take half a player's coins, rounded up (max ${WAYLAY_MAX})`,
  exchange: "Swap cards with the deck",
  masquerade: "Give a player one of your cards, take one of theirs at random",
};

/** How a blocked action is named after "Blocks". */
const BLOCK_NOUN: Partial<Record<ActionType, string>> = {
  foreignAid: "Foreign Aid",
  assassinate: "assassination",
  poison: "poison",
  steal: "stealing",
  waylay: "waylaying",
};

/** The character action of `role`, if it has one. */
export function actionOf(role: Role): ActionType | undefined {
  return (Object.keys(ACTIONS) as ActionType[]).find((a) => ACTIONS[a].claim === role);
}

/** What `role` blocks in this court, in words ("Foreign Aid", "assassination", ...). */
export function blocksText(role: Role, court: Role[]): string | undefined {
  const inPlay = (a: ActionType) => !ACTIONS[a].claim || court.includes(ACTIONS[a].claim!);
  const nouns = (Object.keys(BLOCK_NOUN) as ActionType[])
    .filter((a) => inPlay(a) && blockersOf(a, court).includes(role))
    .map((a) => BLOCK_NOUN[a]!);
  return nouns.length ? nouns.join(" and ") : undefined;
}

/** Who can stop `action` in this court, by name ("Corsair, Changeling"). */
export function blockedByText(action: ActionType, court: Role[]): string | undefined {
  const roles = blockersOf(action, court);
  if (!roles.length) return undefined;
  if (action === "coup") return `${ROLES[roles[0]].name}'s Ransom (${RANSOM_PRICE} coins)`;
  return roles.map((r) => ROLES[r].name).join(", ");
}
