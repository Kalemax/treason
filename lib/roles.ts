// Character and action definitions. To experiment with rules or add new
// characters, start here: the engine reads everything it needs from these tables.

// The Confessor plays only in Rose & Thorn (lib/variants/roseThorn.ts), where it replaces the Envoy.
export type Role = "magnate" | "shade" | "corsair" | "envoy" | "warden" | "confessor";

export type ActionType =
  | "income"
  | "foreignAid"
  | "coup"
  | "tax"
  | "assassinate"
  | "steal"
  | "exchange"
  // Rose & Thorn only (see lib/variants/roseThorn.ts).
  | "defect"
  | "sway"
  | "pilfer"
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
  // Rose & Thorn only. The reworked Confessor's card reads differently (see roleInfo in lib/rules.ts).
  confessor: {
    name: "Confessor",
    epithet: "Keeper of Secrets",
    action: "Consult: swap 1 with the Court. Question: see a rival's card.",
    block: "Blocks stealing.",
    color: "#4a2f14",
    accent: "#f2a65a",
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
  /** Characters that can block this action. */
  blockedBy: Role[];
  /** Who may block: anyone, or only the target. */
  blockers: "anyone" | "target" | "none";
  /**
   * Character the actor claims NOT to hold (an inverted claim: Rose & Thorn's Pilfer). Also
   * challengeable: the actor wins the challenge by holding none of it.
   */
  denies?: Role;
  /** Its cost is paid into the Alms box rather than the Treasury (Rose & Thorn). */
  toAlms?: boolean;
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
  // Rose & Thorn only (see lib/variants/roseThorn.ts).
  defect: { label: "Defect", cost: 1, needsTarget: false, toAlms: true, blockedBy: [], blockers: "none" },
  sway: { label: "Sway", cost: 2, needsTarget: true, toAlms: true, blockedBy: [], blockers: "none" },
  pilfer: { label: "Pilfer", cost: 0, needsTarget: false, denies: "magnate", blockedBy: [], blockers: "none" },
  consult: { label: "Consult", cost: 0, needsTarget: false, claim: "confessor", blockedBy: [], blockers: "none" },
  question: { label: "Question", cost: 0, needsTarget: true, claim: "confessor", blockedBy: [], blockers: "none" },
  denounce: { label: "Denounce", cost: 5, needsTarget: true, claim: "confessor", blockedBy: [], blockers: "none" },
};

/** The claim behind an action, if any: a character held, or (inverted) one not held. */
export function claimOf(a: ActionType): { role: Role; inverted: boolean } | null {
  const info = ACTIONS[a];
  if (info.claim) return { role: info.claim, inverted: false };
  if (info.denies) return { role: info.denies, inverted: true };
  return null;
}

export const ACTION_ORDER: ActionType[] = [
  "income",
  "foreignAid",
  "coup",
  "tax",
  "assassinate",
  "steal",
  "exchange",
];
