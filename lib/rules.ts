// The rules that vary between rule sets (lib/variant.ts), as functions of the game. The engine,
// the bots and the screens ask these instead of reading the base tables in lib/roles.ts directly,
// so a variant changes the game by changing one of these functions. With no variant (or the
// base game) each returns exactly the base table.
import { ACTION_ORDER, ACTIONS, ALL_ROLES, COPIES_PER_ROLE, ROLES, type ActionType, type Role, type RoleInfo } from "./roles";
import type { VariantId } from "./variant";
import * as roseThorn from "./variants/roseThorn";

/** Anything that knows its variant: a Game on the server, a GameView on the client. */
export interface RulesSubject {
  variant?: VariantId | string;
}

/** The characters dealt into this game's Court, COPIES_PER_ROLE of each. */
export function courtRoles(g: RulesSubject): Role[] {
  if (roseThorn.rosesAndThorns(g)) return roseThorn.COURT;
  return ALL_ROLES;
}

/** How many cards this game's Court is built from. */
export function courtSize(g: RulesSubject): number {
  return courtRoles(g).length * COPIES_PER_ROLE;
}

/** The actions on offer in this game, in the order the action picker shows them. */
export function actionsInPlay(g: RulesSubject): ActionType[] {
  if (roseThorn.rosesAndThorns(g)) return roseThorn.actionsOf(g);
  return ACTION_ORDER;
}

/** The characters that can block `action` in this game. */
export function blockersOf(g: RulesSubject, action: ActionType): Role[] {
  // Rose & Thorn: the Confessor blocks stealing in the Envoy's place.
  if (roseThorn.rosesAndThorns(g) && action === "steal") return ["corsair", "confessor"];
  return ACTIONS[action].blockedBy;
}

/** What `action` costs `p` right now. */
export function costOf(_g: RulesSubject, action: ActionType, _p?: unknown): number {
  return ACTIONS[action].cost;
}

/** A character as this game's cards and screens describe it. */
export function roleInfo(g: RulesSubject, role: Role): RoleInfo {
  if (role === "confessor" && roseThorn.confessorReworked(g)) return { ...ROLES.confessor, action: roseThorn.REWORKED_CONFESSOR_ACTION };
  return ROLES[role];
}
