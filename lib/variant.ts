// Which rule set this build plays. The base game leaves `rules` empty and shows nothing; a
// variant branch names itself here and lists what it changes, and that is shown on the home page
// and at the top of the in-game reference so testers know what they are playing.
import { MUST_COUP_AT, SEALED_COUP_COST, SEALS_PER_PLAYER, UNSEALED_COUP_COST } from "./roles";

export interface Variant {
  /** Short slug, also used to keep each variant's saved games apart. */
  id: string;
  name: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

const dealt: number = SEALS_PER_PLAYER;
const seals = dealt === 1 ? "one Coup seal" : `${dealt} Coup seals`;

export const VARIANT: Variant = {
  id: dealt > 0 ? "coup-limits" : "coup-cost-10",
  name: dealt > 0 ? "Sealed Coups" : "Costly Coups",
  rules:
    dealt > 0
      ? [
          `Everyone starts with ${seals}, shown on their seat.`,
          `A Coup with a seal costs ${SEALED_COUP_COST} and breaks the seal. Without one a Coup costs ${UNSEALED_COUP_COST}.`,
          "Broken seals never come back.",
          `${MUST_COUP_AT}+ coins: you must still Coup, so a kill is always in reach.`,
        ]
      : [
          `No Coup seals are dealt: every Coup costs ${UNSEALED_COUP_COST} coins, not ${SEALED_COUP_COST}.`,
          `${MUST_COUP_AT}+ coins: you must still Coup, so a kill is always in reach.`,
        ],
};
