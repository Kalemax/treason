// Rose & Thorn: the variants "rose-thorn" and "rose-thorn-confessor" (the Confessor reworked).
//
//  - Houses. Every player sits with the Rose or the Thorn, in public, alternating around the table
//    from whoever goes first. Hostile actions (Coup, Assassinate, Steal, Question, Denounce) and
//    blocking Foreign Aid may only be aimed at the other house, unless everyone left is in one
//    house (a free-for-all). Challenges are never restricted.
//  - Defect (pay 1) and Sway (pay 2) change a house; their coins go into the Alms box. Pilfer takes
//    the whole box, claiming the actor holds no Magnate (an inverted claim).
//  - The Confessor replaces the Envoy in the Court: Consult (draw 1, return 1), Question (see one
//    of a player's cards, maybe make them swap it), and it blocks stealing. Reworked, the Question
//    looks at a random card and pays 1 coin, and the Confessor gains the Denounce.
//
// The rule hooks in lib/rules.ts and the engine (its "Rose & Thorn" section) read from here.
// Nothing in this file applies to any other variant.
import type { Game, Player } from "../engine";
import { ACTIONS, ALL_ROLES, type ActionType, type Role } from "../roles";
import { plays, type VariantId } from "../variant";

interface Subject {
  variant?: string;
}

export const ROSE_THORN: VariantId[] = ["rose-thorn", "rose-thorn-confessor"];

/** Is this game (or view) played with the houses, the Alms box and the Confessor? */
export function rosesAndThorns(g: Subject | null | undefined): boolean {
  return plays(g, ...ROSE_THORN);
}

/** Is this the reworked Confessor (a random, paid Question, and the Denounce)? */
export function confessorReworked(g: Subject | null | undefined): boolean {
  return plays(g, "rose-thorn-confessor");
}

// ---------------------------------------------------------------- tables

/** The two houses. Every player sits with one, in public. */
export type House = "rose" | "thorn";

export const HOUSES: Record<House, { name: string; color: string }> = {
  rose: { name: "Rose", color: "#e6739f" },
  thorn: { name: "Thorn", color: "#a9c46c" },
};

export const otherHouse = (h: House): House => (h === "rose" ? "thorn" : "rose");

/** Cards drawn from the Court by Consult. */
export const CONSULT_DRAW = 1;

/** Coins a reworked Question takes from the Treasury once it resolves. */
export const QUESTION_PAY = 1;

/** Actions aimed at a player and so barred against your own house (unless it is a free-for-all). */
export const HOSTILE: ActionType[] = ["coup", "assassinate", "steal", "question", "denounce"];

export const isHostile = (a: ActionType): boolean => HOSTILE.includes(a);

/** The house actions, as the action picker groups them. */
export const HOUSE_ACTIONS: ActionType[] = ["defect", "sway", "pilfer"];

/** The Court: the base five with the Confessor in the Envoy's place. */
export const COURT: Role[] = ALL_ROLES.map((r) => (r === "envoy" ? "confessor" : r));

/** The actions on offer, in the order the engine and the bots list them. */
export function actionsOf(g: Subject): ActionType[] {
  const list: ActionType[] = ["income", "foreignAid", "coup", "defect", "sway", "pilfer", "tax", "assassinate", "steal", "consult", "question"];
  return confessorReworked(g) ? [...list, "denounce"] : list;
}

/** The character tiles of the action picker, in order (the Confessor's actions together). */
export function characterActionsOf(g: Subject): ActionType[] {
  return confessorReworked(g)
    ? ["tax", "assassinate", "steal", "question", "denounce", "consult"]
    : ["tax", "assassinate", "steal", "consult", "question"];
}

/** The reworked Confessor's card text: one action per line (the card face sets each on its own). */
export const REWORKED_CONFESSOR_ACTION =
  "Question: see a random card, +1 coin.\nDenounce (5): name a card. If held, it is lost.\nConsult: draw 1, return 1.";

// ---------------------------------------------------------------- houses

const alive = (p: Player) => p.cards.some((c) => !c.revealed);

export function houseOf(p: { house?: House }): House {
  return p.house ?? "rose";
}

/**
 * Everyone still in the game shares one house: then nobody is protected by it. Always true outside
 * Rose & Thorn, so the house rule never restricts anything there.
 */
export function freeForAll(g: Game): boolean {
  if (!rosesAndThorns(g)) return true;
  const living = g.players.filter(alive);
  return living.every((p) => houseOf(p) === houseOf(living[0]));
}

/**
 * The one house rule: may `actor` act against `target` (a hostile action, or blocking their Foreign
 * Aid)? Never against yourself or the exiled, and never against your own house unless the whole
 * table is in one house.
 */
export function canTarget(g: Game, actor: Player, target: Player): boolean {
  if (target.id === actor.id || !alive(target)) return false;
  return freeForAll(g) || houseOf(actor) !== houseOf(target);
}

/** Players `p` may aim `action` at right now. */
export function legalTargets(g: Game, p: Player, action: ActionType): Player[] {
  if (!ACTIONS[action].needsTarget) return [];
  return g.players.filter((t) => (isHostile(action) ? canTarget(g, p, t) : t.id !== p.id && alive(t)));
}

// ---------------------------------------------------------------- private notes

/**
 * A card one player has privately seen in another's hand (by Questioning them). Kept until that
 * card changes or is lost. Server only: the bots read their own; in the reworked Confessor each
 * player's view also carries their own (you.known).
 */
export interface Note {
  cardIndex: number;
  role: Role;
}

/** Forget what anyone privately saw of `playerId`'s hand (one card, or all of it). */
export function forget(g: Game, playerId: string, cardIndex?: number): void {
  for (const bySubject of Object.values(g.notes ?? {})) {
    const list = bySubject[playerId];
    if (!list) continue;
    const kept = cardIndex === undefined ? [] : list.filter((n) => n.cardIndex !== cardIndex);
    if (kept.length) bySubject[playerId] = kept;
    else delete bySubject[playerId];
  }
}

export function remember(g: Game, viewerId: string, subjectId: string, note: Note): void {
  const bySubject = ((g.notes ??= {})[viewerId] ??= {});
  bySubject[subjectId] = [...(bySubject[subjectId] ?? []).filter((n) => n.cardIndex !== note.cardIndex), note];
}

/**
 * The face-down cards of `subjectId` that `viewerId` has privately seen and that are still what
 * they were. Only ever for the viewer's own eyes (their view, or a bot's own reasoning).
 */
export function notesOn(g: Game, viewerId: string, subjectId: string): Note[] {
  const subject = g.players.find((p) => p.id === subjectId);
  if (!subject) return [];
  return (g.notes?.[viewerId]?.[subjectId] ?? []).filter((n) => subject.cards[n.cardIndex] && !subject.cards[n.cardIndex].revealed);
}
