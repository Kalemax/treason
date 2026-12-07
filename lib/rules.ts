// The rules that vary between rule sets (lib/variant.ts), as functions of the game. The engine,
// the bots and the screens ask these instead of reading the base tables in lib/roles.ts directly,
// so a variant changes the game by changing one of these functions. With no variant (or the
// base game) each returns exactly the base table.
import { ACTION_ORDER, ACTIONS, ALL_ROLES, COPIES_PER_ROLE, type ActionType, type Role } from "./roles";
import type { VariantId } from "./variant";
import { courtActions, courtOf, isRivalCourt, seatBlockers } from "./variants/rivalCourt";

/** Anything that knows its variant: a Game on the server, a GameView on the client. */
export interface RulesSubject {
  variant?: VariantId | string;
  /** The Rival Court: the five characters the host picked (lib/variants/rivalCourt.ts). */
  court?: Role[];
}

/** The characters dealt into this game's Court, COPIES_PER_ROLE of each. */
export function courtRoles(_g: RulesSubject): Role[] {
  if (isRivalCourt(_g)) return courtOf(_g);
  return ALL_ROLES;
}

/** How many cards this game's Court is built from. */
export function courtSize(g: RulesSubject): number {
  return courtRoles(g).length * COPIES_PER_ROLE;
}

/** The actions on offer in this game, in the order the action picker shows them. */
export function actionsInPlay(_g: RulesSubject): ActionType[] {
  if (isRivalCourt(_g)) return courtActions(courtOf(_g));
  return ACTION_ORDER;
}

/** The characters that can block `action` in this game. */
export function blockersOf(_g: RulesSubject, action: ActionType): Role[] {
  // The Rival Court: blocks go by seat, whoever holds it (and a Castellan ransoms a Coup).
  if (isRivalCourt(_g)) return seatBlockers(action, courtOf(_g));
  return ACTIONS[action].blockedBy;
}

/** What `action` costs `p` right now. */
export function costOf(_g: RulesSubject, action: ActionType, _p?: unknown): number {
  return ACTIONS[action].cost;
}
