// The rule sets a game can be played under. Every game records its variant when it is created
// (the host picks it on the home page, and can change it in the lobby), and the engine, the bots
// and the screens read it from the game. The base game has no rule changes; every other variant
// lists what it changes, shown on the home page, in the lobby and at the top of the reference.

export type VariantId =
  | "base"
  | "sharper-shade"
  | "sharper-shade-spoils"
  | "bounty"
  | "sealed-coups"
  | "costly-coups"
  | "twins"
  | "rose-thorn"
  | "rose-thorn-confessor"
  | "rival-court";

export interface Variant {
  id: VariantId;
  name: string;
  /** One line for the picker. */
  blurb: string;
  /** One line per rule that differs from the base game. */
  rules: string[];
}

export const VARIANTS: Record<VariantId, Variant> = {
  base: {
    id: "base",
    name: "Classic",
    blurb: "The original five characters and rules.",
    rules: [],
  },
  "sharper-shade": {
    id: "sharper-shade",
    name: "Sharper Shade",
    blurb: "A blocked assassination costs nothing.",
    rules: ["A blocked assassination costs nothing: the Shade gets the 3 coins back."],
  },
  "sharper-shade-spoils": {
    id: "sharper-shade-spoils",
    name: "Sharper Shade with Spoils",
    blurb: "Blocked assassinations are refunded, and the Shade loots the exiled.",
    rules: [
      "A blocked assassination costs nothing: the Shade gets the 3 coins back.",
      "An assassination that exiles its target gives the Shade all of that player's coins.",
    ],
  },
  bounty: {
    id: "bounty",
    name: "Bounty",
    blurb: "Exposing a bluff pays; everyone's claims are on show.",
    rules: [
      "Expose a bluff and collect a bounty of 2 coins: from the liar's purse as far as it goes, the Treasury paying the rest.",
      "Claims on show: each seat lists the characters that player has claimed since their hand last changed.",
    ],
  },
  "sealed-coups": {
    id: "sealed-coups",
    name: "Sealed Coups",
    blurb: "One cheap Coup each; after that a Coup costs 10.",
    rules: [
      "Everyone starts with one Coup seal, shown on their seat.",
      "A Coup with a seal costs 7 and breaks the seal. Without one a Coup costs 10.",
      "Broken seals never come back.",
      "10+ coins: you must still Coup, so a kill is always in reach.",
    ],
  },
  "costly-coups": {
    id: "costly-coups",
    name: "Costly Coups",
    blurb: "Every Coup costs 10.",
    rules: [
      "No Coup seals are dealt: every Coup costs 10 coins, not 7.",
      "10+ coins: you must still Coup, so a kill is always in reach.",
    ],
  },
  twins: {
    id: "twins",
    name: "Twins",
    blurb: "Claim a pair of one character for a stronger power.",
    rules: [
      "With two cards you may claim a pair of one character for a stronger power.",
      "Two Magnates, Windfall: take 5 coins. Cannot be blocked.",
      "Two Shades, Ambush: pay 3, target loses a card. Cannot be blocked.",
      "Two Corsairs, Plunder: take up to 4 coins from a player. Blocked like Steal.",
      "Two Envoys, Grand Exchange: draw 4 from the Court, keep 2.",
      "Two Wardens, Bulwark: block a Coup aimed at you. The 7 coins stay spent.",
      "A pair is proven only by showing both cards. Fail and you lose one card, as for any claim.",
    ],
  },
  "rose-thorn": {
    id: "rose-thorn",
    name: "Rose & Thorn",
    blurb: "Two houses, an Alms box, and the Confessor.",
    rules: [
      "Everyone sits with the Rose or the Thorn, in the open. You may not Coup, Assassinate, Steal from, Question or block your own house, unless everyone left is in one house.",
      "Defect (pay 1) changes your own house; Sway (pay 2) changes another player's. Neither can be challenged or blocked.",
      "Those coins go into the Alms box. Pilfer takes the whole box and claims you hold no Magnate: anyone may challenge.",
      "The Confessor replaces the Envoy: Consult (draw 1, return 1), Question (see one card of a player and maybe make them swap it), and blocks stealing.",
    ],
  },
  "rose-thorn-confessor": {
    id: "rose-thorn-confessor",
    name: "Rose & Thorn: Confessor reworked",
    blurb: "Rose & Thorn with a paid Question and the Denounce.",
    rules: [
      "Everyone sits with the Rose or the Thorn, in the open. You may not Coup, Assassinate, Steal from, Question, Denounce or block your own house, unless everyone left is in one house.",
      "Defect (pay 1) changes your own house; Sway (pay 2) changes another player's. Neither can be challenged or blocked.",
      "Those coins go into the Alms box. Pilfer takes the whole box and claims you hold no Magnate: anyone may challenge.",
      "The Confessor replaces the Envoy and blocks stealing. Question: see one of a player's cards, drawn at random, maybe make them swap it, and take 1 coin.",
      "Denounce (Confessor, pay 5): name a character. If the target holds it they lose it; if not, the coins are lost and the table learns they hold none. Consult: draw 1, return 1.",
    ],
  },
  "rival-court": {
    id: "rival-court",
    name: "The Rival Court",
    blurb: "Five new rivals: pick who holds each seat at court.",
    rules: [
      "Five seats at court (Coin, Blade, Shield, Hand, Whisper), each with a classic and a rival; the host picks one per seat, and blocks go by seat.",
      "Usurer (Coin): Collect 2 coins, +1 per lost card on the table, up to 5. Blocks Foreign Aid.",
      "Poisoner (Blade): pay 2 to poison a player; at the start of their next turn they pay 3 or lose a card.",
      "Castellan (Shield): blocks killing; when Couped, pay 4 to turn the Coup away (a claim, so it can be challenged).",
      "Brigand (Hand): Waylay takes half a player's coins, rounded up, up to 4. Blocks theft.",
      "Changeling (Whisper): Masquerade gives a player, or the Court, a card of yours for one of theirs at random. Blocks theft.",
    ],
  },
};

/** The order variants are offered in. */
export const VARIANT_ORDER: VariantId[] = [
  "base",
  "sharper-shade",
  "sharper-shade-spoils",
  "bounty",
  "sealed-coups",
  "costly-coups",
  "twins",
  "rose-thorn",
  "rose-thorn-confessor",
  "rival-court",
];

export function isVariantId(x: unknown): x is VariantId {
  return typeof x === "string" && Object.prototype.hasOwnProperty.call(VARIANTS, x);
}

/** The variant a game (or view) plays. Games saved before variants existed play the base game. */
export function variantOf(g: { variant?: string } | null | undefined): Variant {
  const id = g?.variant;
  return isVariantId(id) ? VARIANTS[id] : VARIANTS.base;
}

/** True if `g` plays one of `ids`. */
export function plays(g: { variant?: string } | null | undefined, ...ids: VariantId[]): boolean {
  return ids.includes(variantOf(g).id);
}
