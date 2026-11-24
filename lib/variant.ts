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
  id: "confessor-rework",
  name: "Rose & Thorn: Confessor reworked",
  rules: [
    "Everyone sits with the Rose or the Thorn, in the open. You may not Coup, Assassinate, Steal from, Question, Denounce or block your own house, unless everyone left is in one house.",
    "Defect (pay 1) changes your own house; Sway (pay 2) changes another player's. Neither can be challenged or blocked.",
    "Those coins go into the Alms box. Pilfer takes the whole box and claims you hold no Magnate: anyone may challenge.",
    "The Confessor replaces the Envoy and blocks stealing. Question: see one of a player's cards, drawn at random, maybe make them swap it, and take 1 coin.",
    "Denounce (Confessor, pay 5): name a character. If the target holds it they lose it; if not, the coins are lost and the table learns they hold none. Consult: draw 1, return 1.",
  ],
};
