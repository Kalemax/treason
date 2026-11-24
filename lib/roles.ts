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
  | "exchange";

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

// Sealed Coups. Each player starts with SEALS_PER_PLAYER Coup seals. A Coup made with a seal
// costs the classic price and breaks the seal; once a player's seals are gone every Coup costs
// more. The forced Coup at MUST_COUP_AT is unchanged and always affordable, so a kill is never
// out of reach and the game cannot gridlock.
//
// Measured with `npm run sim -- N seals=0|1|2` (share of cards lost to a Coup at 3+ players):
// base game ~45%, one seal each ~37%, no seals (every Coup costs 10) ~15-19%, with
// Assassination's share doubling and games under 10% longer. One seal keeps the choice of when
// to spend the cheap Coup; none is the blunt version. Every rules line, price and seat glyph
// follows this number.
export const SEALS_PER_PLAYER: number = 0;
export const SEALED_COUP_COST = 7;
export const UNSEALED_COUP_COST = 10;

/** What a Coup costs this player right now: 7 with a seal left, 10 without. Missing = no seals. */
export function coupCost(p: { seals?: number }): number {
  return (p.seals ?? 0) > 0 ? SEALED_COUP_COST : UNSEALED_COUP_COST;
}

/** What `action` costs this player. Only the Coup's price depends on who pays it. */
export function actionCost(action: ActionType, p: { seals?: number }): number {
  return action === "coup" ? coupCost(p) : ACTIONS[action].cost;
}

export interface ActionInfo {
  label: string;
  /** Base price. A Coup's real price depends on the player's seals: use actionCost / coupCost. */
  cost: number;
  needsTarget: boolean;
  /** Character the actor must claim, if any. Claimed actions can be challenged. */
  claim?: Role;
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
  coup: { label: "Coup", cost: SEALED_COUP_COST, needsTarget: true, blockedBy: [], blockers: "none" },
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
