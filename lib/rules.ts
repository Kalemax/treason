// The rules that vary between rule sets (lib/variant.ts), as functions of the game. The engine,
// the bots and the screens ask these instead of reading the base tables in lib/roles.ts directly,
// so a variant changes the game by changing one of these functions. With no variant (or the
// base game) each returns exactly the base table.
import { ACTION_ORDER, ACTIONS, ALL_ROLES, COPIES_PER_ROLE, ROLES, type ActionInfo, type ActionType, type Role, type RoleInfo } from "./roles";
import type { VariantId } from "./variant";
import { shadeCardText } from "./variants/shade";
import { coupCost } from "./variants/coups";
import { PAIR_ACTIONS, pairBlockOf, playsTwins } from "./variants/twins";
import { courtActions, courtOf, isRivalCourt, seatBlockers } from "./variants/rivalCourt";
import * as roseThorn from "./variants/roseThorn";

/** Anything that knows its variant: a Game on the server, a GameView on the client. */
export interface RulesSubject {
  variant?: VariantId | string;
  /** The Rival Court: the five characters the host picked (lib/variants/rivalCourt.ts). */
  court?: Role[];
}

/** The characters dealt into this game's Court, COPIES_PER_ROLE of each. */
export function courtRoles(g: RulesSubject): Role[] {
  if (isRivalCourt(g)) return courtOf(g);
  if (roseThorn.rosesAndThorns(g)) return roseThorn.COURT;
  return ALL_ROLES;
}

/** How many cards this game's Court is built from. */
export function courtSize(g: RulesSubject): number {
  return courtRoles(g).length * COPIES_PER_ROLE;
}

/** The actions on offer in this game, in the order the action picker shows them. */
export function actionsInPlay(g: RulesSubject): ActionType[] {
  // Twins adds the pair actions.
  if (playsTwins(g)) return [...ACTION_ORDER, ...PAIR_ACTIONS];
  if (isRivalCourt(g)) return courtActions(courtOf(g));
  if (roseThorn.rosesAndThorns(g)) return roseThorn.actionsOf(g);
  return ACTION_ORDER;
}

/** The characters that can block `action` in this game. */
export function blockersOf(g: RulesSubject, action: ActionType): Role[] {
  // Twins: the target of a Coup may block it with two Wardens (Bulwark).
  if (pairBlockOf(g, action)) return ["warden"];
  // The Rival Court: blocks go by seat, whoever holds it (and a Castellan ransoms a Coup).
  if (isRivalCourt(g)) return seatBlockers(action, courtOf(g));
  // Rose & Thorn: the Confessor blocks stealing in the Envoy's place.
  if (roseThorn.rosesAndThorns(g) && action === "steal") return ["corsair", "confessor"];
  return ACTIONS[action].blockedBy;
}

/** Who may block `action` in this game: anyone, only its target, or nobody. */
export function blockScope(g: RulesSubject, action: ActionType): ActionInfo["blockers"] {
  if (pairBlockOf(g, action)) return "target";
  return ACTIONS[action].blockers;
}

/** What `action` costs `p` right now. */
export function costOf(g: RulesSubject, action: ActionType, p?: unknown): number {
  // Sealed / Costly Coups: a Coup costs 7 with a seal, 10 without (lib/variants/coups.ts).
  if (action === "coup") return coupCost(g, p);
  return ACTIONS[action].cost;
}

/** `role`'s card (name, colours and rules text) as this game plays it. */
export function roleInfo(g: RulesSubject, role: Role): RoleInfo {
  const info = ROLES[role];
  if (role === "shade") return { ...info, action: shadeCardText(g) ?? info.action };
  if (role === "confessor" && roseThorn.confessorReworked(g)) return { ...info, action: roseThorn.REWORKED_CONFESSOR_ACTION };
  return info;
}
