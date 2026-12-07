// Sharper Shade (lib/variant.ts: "sharper-shade", "sharper-shade-spoils"). A blocked
// assassination hands the Shade its 3 coins back; with Spoils, an assassination that exiles its
// target also hands the Shade all of that player's coins. Everything here is keyed on the game's
// variant, so the base game and every other variant are untouched.
import type { ActionType } from "../roles";
import { plays } from "../variant";
import type { RulesSubject } from "../rules";

/** True if `g` plays either Sharper Shade variant. */
export function playsShade(g: RulesSubject): boolean {
  return plays(g, "sharper-shade", "sharper-shade-spoils");
}

/** The cost of `action` comes back to the actor if a block stops it. */
export function refundIfBlocked(g: RulesSubject, action: ActionType): boolean {
  return action === "assassinate" && playsShade(g);
}

/** If `action`'s target is exiled during it, the actor takes the target's coins. */
export function takesSpoils(g: RulesSubject, action: ActionType): boolean {
  return action === "assassinate" && plays(g, "sharper-shade-spoils");
}

/** Who takes `loserId`'s coins if `act` exiles them: the actor, when the action carries spoils. */
export function spoilsFor(
  g: RulesSubject,
  act: { type: ActionType; actorId: string; targetId?: string },
  loserId: string,
): string | undefined {
  return takesSpoils(g, act.type) && act.targetId === loserId ? act.actorId : undefined;
}

/** The Shade's card text in this game, or undefined to keep the base text. */
export function shadeCardText(g: RulesSubject): string | undefined {
  if (!playsShade(g)) return undefined;
  return takesSpoils(g, "assassinate")
    ? "Assassinate: pay 3, target loses an influence. Refunded if blocked; take an exiled target's coins."
    : "Assassinate: pay 3, target loses an influence. Refunded if blocked.";
}

/** The action picker's one-line effect for Assassinate, or undefined to keep the base line. */
export function shadePickerEffect(g: RulesSubject): string | undefined {
  if (!playsShade(g)) return undefined;
  return takesSpoils(g, "assassinate") ? "Kill · refund if blocked · spoils" : "Kill · refund if blocked";
}

/** The reference chart's effect for Assassinate, or undefined to keep the base line. */
export function shadeReferenceEffect(g: RulesSubject): string | undefined {
  if (!playsShade(g)) return undefined;
  return takesSpoils(g, "assassinate")
    ? "Target loses an influence. Refunded if blocked; exile them to take their coins"
    : "Target loses an influence. Refunded if blocked";
}
