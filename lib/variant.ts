// Which rule set this build plays. The base game leaves `rules` empty and shows nothing; a
// variant branch names itself here and lists what it changes, and that is shown on the home page
// and at the top of the in-game reference so testers know what they are playing.
import { CHALLENGE_BOUNTY } from "./roles";

export interface Variant {
  /** Short slug, also used to keep each variant's saved games apart. */
  id: string;
  name: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

export const VARIANT: Variant = {
  id: "challenge-bounty",
  name: "Bounty",
  rules: [
    `Expose a bluff and collect a bounty of ${CHALLENGE_BOUNTY} coins: from the liar's purse as far as it goes, the Treasury paying the rest.`,
    "Claims on show: each seat lists the characters that player has claimed since their hand last changed.",
  ],
};
