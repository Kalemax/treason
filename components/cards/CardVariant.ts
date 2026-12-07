import { createContext } from "react";
import type { VariantId } from "@/lib/variant";

/**
 * The rule set the cards on screen belong to, so a card reads as this game plays it (see
 * `roleInfo` in lib/rules.ts). Provided around the game screen; missing means the base game.
 */
export const CardVariant = createContext<VariantId | undefined>(undefined);
