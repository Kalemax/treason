"use client";
import { createContext } from "react";
import type { Role } from "@/lib/roles";

/** The rules lines a card shows, when a game's variant words them differently from lib/roles.ts. */
export interface CardRules {
  action?: string;
  block?: string;
}

/**
 * Lets a game's variant reword what the cards say (The Rival Court names only the blocks that are
 * in play in its court). Unset, or returning null for a character, cards show lib/roles.ts as is.
 */
export const CardTextContext = createContext<((role: Role) => CardRules | null) | null>(null);
