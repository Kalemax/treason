// Which rule set this build plays. The base game leaves `rules` empty and shows nothing; a
// variant branch names itself here and lists what it changes, and that is shown on the home page
// and at the top of the in-game reference so testers know what they are playing.
export interface Variant {
  /** Short slug, also used to keep each variant's saved games apart. */
  id: string;
  name: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

export const VARIANT: Variant = {
  id: "twin-claims",
  name: "Twins",
  rules: [
    "With two cards you may claim a pair of one character for a stronger power.",
    "Two Magnates, Windfall: take 5 coins. Cannot be blocked.",
    "Two Shades, Ambush: pay 3, target loses a card. Cannot be blocked.",
    "Two Corsairs, Plunder: take up to 4 coins from a player. Blocked like Steal.",
    "Two Envoys, Grand Exchange: draw 4 from the Court, keep 2.",
    "Two Wardens, Bulwark: block a Coup aimed at you. The 7 coins stay spent.",
    "A pair is proven only by showing both cards. Fail and you lose one card, as for any claim.",
  ],
};
