// Which rule set this build plays. The base game leaves `rules` empty and shows nothing; a
// variant branch names itself here and lists what it changes, and that is shown on the home page
// and at the top of the in-game reference so testers know what they are playing.
import { ACTIONS, SHADE_SPOILS } from "./roles";
export interface Variant {
  /** Short slug, also used to keep each variant's saved games apart. */
  id: string;
  name: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

const refund = `A blocked assassination costs nothing: the Shade gets the ${ACTIONS.assassinate.cost} coins back.`;
const spoils = "An assassination that exiles its target gives the Shade all of that player's coins.";

// The spoils rule is a switch (SHADE_SPOILS in lib/roles.ts); each setting is its own build.
export const VARIANT: Variant = SHADE_SPOILS
  ? { id: "assassin-buff-spoils", name: "Sharper Shade with Spoils", rules: [refund, spoils] }
  : { id: "assassin-buff", name: "Sharper Shade", rules: [refund] };
