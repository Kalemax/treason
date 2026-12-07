// Character and action definitions. To experiment with rules or add new
// characters, start here: the engine reads everything it needs from these tables.

export type Role = "magnate" | "shade" | "corsair" | "envoy" | "warden";

export type ActionType =
  | "income"
  | "foreignAid"
  | "coup"
  | "tax"
  | "assassinate"
  | "steal"
  | "exchange"
  // Twins (lib/variants/twins.ts): the actor claims to hold two of the same character.
  | "windfall"
  | "ambush"
  | "plunder"
  | "grandExchange";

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
  envoy: {
    name: "Envoy",
    epithet: "Voice of the Crown",
    action: "Exchange: draw 2 from the Court, return 2.",
    block: "Blocks stealing.",
    color: "#2f5a2a",
    accent: "#b8e05a",
  },
  warden: {
    name: "Warden",
    epithet: "Shield of the Court",
    block: "Blocks assassination.",
    color: "#7a1730",
    accent: "#e9e3d6",
  },
};

export const ALL_ROLES: Role[] = ["magnate", "shade", "corsair", "envoy", "warden"];
export const COPIES_PER_ROLE = 3;
export const STARTING_COINS = 2;
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const MUST_COUP_AT = 10;

export interface ActionInfo {
  label: string;
  cost: number;
  needsTarget: boolean;
  /** Character the actor must claim, if any. Claimed actions can be challenged. */
  claim?: Role;
  /** Twins: the actor claims to hold two of `claim`, not one. Needs two face-down cards. */
  pair?: boolean;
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
  coup: { label: "Coup", cost: 7, needsTarget: true, blockedBy: [], blockers: "none" },
  tax: { label: "Tax", cost: 0, needsTarget: false, claim: "magnate", blockedBy: [], blockers: "none" },
  assassinate: {
    label: "Assassinate",
    cost: 3,
    needsTarget: true,
    claim: "shade",
    blockedBy: ["warden"],
    blockers: "target",
  },
  steal: {
    label: "Steal",
    cost: 0,
    needsTarget: true,
    claim: "corsair",
    blockedBy: ["corsair", "envoy"],
    blockers: "target",
  },
  exchange: {
    label: "Exchange",
    cost: 0,
    needsTarget: false,
    claim: "envoy",
    blockedBy: [],
    blockers: "none",
  },
  // Twins only: in play when the game's variant offers them (see actionsInPlay in lib/rules.ts).
  windfall: { label: "Windfall", cost: 0, needsTarget: false, claim: "magnate", pair: true, blockedBy: [], blockers: "none" },
  ambush: { label: "Ambush", cost: 3, needsTarget: true, claim: "shade", pair: true, blockedBy: [], blockers: "none" },
  plunder: {
    label: "Plunder",
    cost: 0,
    needsTarget: true,
    claim: "corsair",
    pair: true,
    blockedBy: ["corsair", "envoy"],
    blockers: "target",
  },
  grandExchange: { label: "Grand Exchange", cost: 0, needsTarget: false, claim: "envoy", pair: true, blockedBy: [], blockers: "none" },
};

export const ACTION_ORDER: ActionType[] = [
  "income",
  "foreignAid",
  "coup",
  "tax",
  "assassinate",
  "steal",
  "exchange",
];
