// Character and action definitions. To experiment with rules or add new
// characters, start here: the engine reads everything it needs from these tables.

// The Envoy is not part of this variant's Court; the Confessor takes its place.
export type Role = "magnate" | "shade" | "corsair" | "confessor" | "warden";

/** The two houses. Every player sits with one, in public. */
export type House = "rose" | "thorn";

export type ActionType =
  | "income"
  | "foreignAid"
  | "coup"
  | "defect"
  | "sway"
  | "pilfer"
  | "tax"
  | "assassinate"
  | "steal"
  | "consult"
  | "question"
  | "denounce";

export interface RoleInfo {
  name: string;
  /** Flavour line for the card and anywhere a character is introduced. No rules meaning. */
  epithet: string;
  action?: string;
  block?: string;
  color: string;
  accent: string;
}

export const ROLES: Record<Role, RoleInfo> = {
  magnate: {
    name: "Magnate",
    epithet: "Master of the Treasury",
    action: "Tax: take 3 coins from the Treasury.",
    block: "Blocks Foreign Aid.",
    color: "#5b2a86",
    accent: "#e8b84a",
  },
  shade: {
    name: "Shade",
    epithet: "Knife in the Dark",
    action: "Assassinate: pay 3 coins, target loses an influence.",
    color: "#22232b",
    accent: "#e0413a",
  },
  corsair: {
    name: "Corsair",
    epithet: "Scourge of the Coast",
    action: "Steal: take 2 coins from another player.",
    block: "Blocks stealing.",
    color: "#173f6b",
    accent: "#5fd0e6",
  },
  confessor: {
    name: "Confessor",
    epithet: "Keeper of Secrets",
    // One action per line; the card face sets each on its own line.
    action: "Question: see a random card, +1 coin.\nDenounce (5): name a card. If held, it is lost.\nConsult: draw 1, return 1.",
    block: "Blocks stealing.",
    color: "#4a2f14",
    accent: "#f2a65a",
  },
  warden: {
    name: "Warden",
    epithet: "Shield of the Court",
    block: "Blocks assassination.",
    color: "#7a1730",
    accent: "#e9e3d6",
  },
};

export const ALL_ROLES: Role[] = ["magnate", "shade", "corsair", "confessor", "warden"];
export const COPIES_PER_ROLE = 3;
export const STARTING_COINS = 2;
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const MUST_COUP_AT = 10;

export const HOUSES: Record<House, { name: string; color: string }> = {
  rose: { name: "Rose", color: "#e6739f" },
  thorn: { name: "Thorn", color: "#a9c46c" },
};

export const otherHouse = (h: House): House => (h === "rose" ? "thorn" : "rose");

export interface ActionInfo {
  label: string;
  cost: number;
  needsTarget: boolean;
  /** Character the actor must claim, if any. Claimed actions can be challenged. */
  claim?: Role;
  /**
   * Character the actor claims NOT to hold (an inverted claim). Also challengeable: the
   * challenge is won by the actor when they hold none of it.
   */
  denies?: Role;
  /** Aimed at a player and so barred against your own house (unless it is a free-for-all). */
  hostile?: boolean;
  /** Its cost is paid into the Alms box rather than the Treasury. */
  toAlms?: boolean;
  /** Characters that can block this action. */
  blockedBy: Role[];
  /** Who may block: anyone, or only the target. */
  blockers: "anyone" | "target" | "none";
}

export const ACTIONS: Record<ActionType, ActionInfo> = {
  income: { label: "Income", cost: 0, needsTarget: false, blockedBy: [], blockers: "none" },
  foreignAid: {
    label: "Foreign Aid",
    cost: 0,
    needsTarget: false,
    blockedBy: ["magnate"],
    blockers: "anyone",
  },
  coup: { label: "Coup", cost: 7, needsTarget: true, hostile: true, blockedBy: [], blockers: "none" },
  defect: { label: "Defect", cost: 1, needsTarget: false, toAlms: true, blockedBy: [], blockers: "none" },
  sway: { label: "Sway", cost: 2, needsTarget: true, toAlms: true, blockedBy: [], blockers: "none" },
  pilfer: { label: "Pilfer", cost: 0, needsTarget: false, denies: "magnate", blockedBy: [], blockers: "none" },
  tax: { label: "Tax", cost: 0, needsTarget: false, claim: "magnate", blockedBy: [], blockers: "none" },
  assassinate: {
    label: "Assassinate",
    cost: 3,
    needsTarget: true,
    hostile: true,
    claim: "shade",
    blockedBy: ["warden"],
    blockers: "target",
  },
  steal: {
    label: "Steal",
    cost: 0,
    needsTarget: true,
    hostile: true,
    claim: "corsair",
    blockedBy: ["corsair", "confessor"],
    blockers: "target",
  },
  consult: {
    label: "Consult",
    cost: 0,
    needsTarget: false,
    claim: "confessor",
    blockedBy: [],
    blockers: "none",
  },
  question: {
    label: "Question",
    cost: 0,
    needsTarget: true,
    hostile: true,
    claim: "confessor",
    blockedBy: [],
    blockers: "none",
  },
  denounce: {
    label: "Denounce",
    cost: 5,
    needsTarget: true,
    hostile: true,
    claim: "confessor",
    blockedBy: [],
    blockers: "none",
  },
};

/** The claim behind an action, if any: a character held, or (inverted) one not held. */
export function claimOf(a: ActionType): { role: Role; inverted: boolean } | null {
  const info = ACTIONS[a];
  if (info.claim) return { role: info.claim, inverted: false };
  if (info.denies) return { role: info.denies, inverted: true };
  return null;
}

/** Cards drawn from the Court by Consult. */
export const CONSULT_DRAW = 1;

/** Coins a Question takes from the Treasury once it resolves. */
export const QUESTION_PAY = 1;

export const ACTION_ORDER: ActionType[] = [
  "income",
  "foreignAid",
  "coup",
  "defect",
  "sway",
  "pilfer",
  "tax",
  "assassinate",
  "steal",
  "consult",
  "question",
  "denounce",
];
