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
  id: "new-cards",
  name: "The Rival Court",
  rules: [
    "Five seats at court (Coin, Blade, Shield, Hand, Whisper), each with a classic and a rival; the host picks one per seat, and blocks go by seat.",
    "Usurer (Coin): Collect 2 coins, +1 per lost card on the table, up to 5. Blocks Foreign Aid.",
    "Poisoner (Blade): pay 2 to poison a player; at the start of their next turn they pay 3 or lose a card.",
    "Castellan (Shield): blocks killing; when Couped, pay 4 to turn the Coup away (a claim, so it can be challenged).",
    "Brigand (Hand): Waylay takes half a player's coins, rounded up, up to 4. Blocks theft.",
    "Changeling (Whisper): Masquerade gives a player a card of yours for one of theirs at random. Blocks theft.",
  ],
};
