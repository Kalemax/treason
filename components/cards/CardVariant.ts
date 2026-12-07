import { createContext, useContext } from "react";
import type { Role, RoleInfo } from "@/lib/roles";
import { roleInfo } from "@/lib/rules";
import type { VariantId } from "@/lib/variant";

/**
 * The rule set the cards on screen belong to, so a card reads as this game plays it (see
 * `roleInfo` in lib/rules.ts). Provided around the game screen; missing means the base game.
 */
export const CardVariant = createContext<VariantId | undefined>(undefined);

/** A character as the cards of the surrounding game describe it. */
export function useRoleInfo(role: Role): RoleInfo {
  return roleInfo({ variant: useContext(CardVariant) }, role);
}
