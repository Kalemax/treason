// Character and action definitions. To experiment with rules or add new
// characters, start here: the engine reads everything it needs from these tables.
//
// The Rival Court: the game always uses five characters, one per seat (Coin, Blade, Shield, Hand,
// Whisper). Each seat has a classic holder and a rival, and the host picks which one sits in the
// Court for this game. Blocks belong to seats, so they work whichever character holds the seat.

export type Role =
  | "magnate"
  | "shade"
  | "corsair"
  | "envoy"
  | "warden"
  | "usurer"
  | "poisoner"
  | "castellan"
  | "brigand"
  | "changeling";

export type Seat = "coin" | "blade" | "shield" | "hand" | "whisper";

export type ActionType =
  | "income"
  | "foreignAid"
  | "coup"
  | "tax"
  | "collect"
  | "assassinate"
  | "poison"
  | "steal"
  | "waylay"
  | "exchange"
  | "masquerade";

export interface RoleInfo {
  name: string;
  /** Flavour line for the card and anywhere a character is introduced. No rules meaning. */
  epithet: string;
  /** The seat at court this character holds. Decides what it blocks (see SEAT_BLOCKS). */
  seat: Seat;
  action?: string;
  block?: string;
  /** Actions this character blocks beyond its seat's (the Castellan's Ransom). */
  extraBlocks?: ActionType[];
  color: string;
  accent: string;
}

// ---------------------------------------------------------------- tunable numbers

/** Usurer's Collect: base take, plus one per face-up card on the table, up to the cap. */
export const COLLECT_BASE = 2;
export const COLLECT_MAX = 5;
/** What a poisoned player pays at the start of their turn to keep their cards. */
export const ANTIDOTE_PRICE = 3;
/** What the Castellan pays to turn away a Coup. */
export const RANSOM_PRICE = 4;
/** Brigand's Waylay takes half a purse, rounded up, up to this. */
export const WAYLAY_MAX = 4;

export const ROLES: Record<Role, RoleInfo> = {
  magnate: {
    name: "Magnate",
    epithet: "Master of the Treasury",
    seat: "coin",
    action: "Tax: take 3 coins from the Treasury.",
    block: "Blocks Foreign Aid.",
    color: "#5b2a86",
    accent: "#e8b84a",
  },
  shade: {
    name: "Shade",
    epithet: "Knife in the Dark",
    seat: "blade",
    action: "Assassinate: pay 3 coins, target loses an influence.",
    color: "#22232b",
    accent: "#e0413a",
  },
  corsair: {
    name: "Corsair",
    epithet: "Scourge of the Coast",
    seat: "hand",
    action: "Steal: take 2 coins from another player.",
    block: "Blocks theft.",
    color: "#173f6b",
    accent: "#5fd0e6",
  },
  envoy: {
    name: "Envoy",
    epithet: "Voice of the Crown",
    seat: "whisper",
    action: "Exchange: draw 2 from the Court, return 2.",
    block: "Blocks theft.",
    color: "#2f5a2a",
    accent: "#b8e05a",
  },
  warden: {
    name: "Warden",
    epithet: "Shield of the Court",
    seat: "shield",
    block: "Blocks assassination and poison.",
    color: "#7a1730",
    accent: "#e9e3d6",
  },
  usurer: {
    name: "Usurer",
    epithet: "Profits from Ruin",
    seat: "coin",
    action: `Collect: take ${COLLECT_BASE} coins, +1 per lost card on the table (max ${COLLECT_MAX}).`,
    block: "Blocks Foreign Aid.",
    color: "#1f3d3a",
    accent: "#e0915a",
  },
  poisoner: {
    name: "Poisoner",
    epithet: "Slow Cup",
    seat: "blade",
    action: `Poison: pay 2. On their next turn the target pays ${ANTIDOTE_PRICE} or loses an influence.`,
    color: "#4a1040",
    accent: "#7dffb0",
  },
  castellan: {
    name: "Castellan",
    epithet: "Keeper of the Gate",
    seat: "shield",
    action: `Ransom: pay ${RANSOM_PRICE} to turn away a Coup.`,
    block: "Blocks killing.",
    extraBlocks: ["coup"],
    color: "#3b4654",
    accent: "#ffb347",
  },
  brigand: {
    name: "Brigand",
    epithet: "Terror of the King's Road",
    seat: "hand",
    action: `Waylay: take half a player's coins, rounded up (max ${WAYLAY_MAX}).`,
    block: "Blocks theft.",
    color: "#3a2a1a",
    accent: "#ff7a45",
  },
  changeling: {
    name: "Changeling",
    epithet: "Face of Many",
    seat: "whisper",
    action: "Masquerade: trade one of your cards for a random one of a player's.",
    block: "Blocks theft.",
    color: "#2a2f6b",
    accent: "#ff8ad8",
  },
};

/** Every character, for galleries and the home page. Play reads the game's court instead. */
export const ALL_ROLES: Role[] = [
  "magnate",
  "shade",
  "warden",
  "corsair",
  "envoy",
  "usurer",
  "poisoner",
  "castellan",
  "brigand",
  "changeling",
];

export const SEATS: Seat[] = ["coin", "blade", "shield", "hand", "whisper"];

export interface SeatInfo {
  name: string;
  /** What the seat stands for, in a word or two. */
  domain: string;
  classic: Role;
  rival: Role;
}

export const SEAT_INFO: Record<Seat, SeatInfo> = {
  coin: { name: "Coin", domain: "wealth", classic: "magnate", rival: "usurer" },
  blade: { name: "Blade", domain: "killing", classic: "shade", rival: "poisoner" },
  shield: { name: "Shield", domain: "protection", classic: "warden", rival: "castellan" },
  hand: { name: "Hand", domain: "theft", classic: "corsair", rival: "brigand" },
  whisper: { name: "Whisper", domain: "cards and secrets", classic: "envoy", rival: "changeling" },
};

/** What the holder of each seat blocks, whoever that is. */
export const SEAT_BLOCKS: Record<Seat, ActionType[]> = {
  coin: ["foreignAid"],
  blade: [],
  shield: ["assassinate", "poison"],
  hand: ["steal", "waylay"],
  whisper: ["steal", "waylay"],
};

/** The base game's five. Also the court of any saved game from before courts existed. */
export const CLASSIC_COURT: Role[] = SEATS.map((s) => SEAT_INFO[s].classic);
export const RIVAL_COURT: Role[] = SEATS.map((s) => SEAT_INFO[s].rival);

/** A court with each seat's holder picked at random. */
export function randomCourt(): Role[] {
  return SEATS.map((s) => (Math.random() < 0.5 ? SEAT_INFO[s].classic : SEAT_INFO[s].rival));
}

/** True if `court` names exactly one character per seat. */
export function isValidCourt(court: unknown): court is Role[] {
  if (!Array.isArray(court) || court.length !== SEATS.length) return false;
  const seats = new Set<Seat>();
  for (const r of court) {
    const info = ROLES[r as Role];
    if (!info) return false;
    seats.add(info.seat);
  }
  return seats.size === SEATS.length;
}

/** The court in seat order. */
export function seatOrder(court: Role[]): Role[] {
  return SEATS.map((s) => court.find((r) => ROLES[r].seat === s)).filter((r): r is Role => !!r);
}

/** The character holding `seat` in `court`. */
export function seatHolder(court: Role[], seat: Seat): Role {
  return court.find((r) => ROLES[r].seat === seat) ?? SEAT_INFO[seat].classic;
}

export function roleBlocks(role: Role, action: ActionType): boolean {
  const info = ROLES[role];
  return SEAT_BLOCKS[info.seat].includes(action) || !!info.extraBlocks?.includes(action);
}

/** The characters in `court` that can block `action`, in seat order. */
export function blockersOf(action: ActionType, court: Role[]): Role[] {
  return seatOrder(court).filter((r) => roleBlocks(r, action));
}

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
  /** Who may block: anyone, or only the target. Which characters block is set by seat (blockersOf). */
  blockers: "anyone" | "target" | "none";
}

export const ACTIONS: Record<ActionType, ActionInfo> = {
  income: { label: "Income", cost: 0, needsTarget: false, blockers: "none" },
  foreignAid: { label: "Foreign Aid", cost: 0, needsTarget: false, blockers: "anyone" },
  // Only the Castellan's Ransom can stop a Coup, and only when the Castellan is in the Court.
  coup: { label: "Coup", cost: 7, needsTarget: true, blockers: "target" },
  tax: { label: "Tax", cost: 0, needsTarget: false, claim: "magnate", blockers: "none" },
  collect: { label: "Collect", cost: 0, needsTarget: false, claim: "usurer", blockers: "none" },
  assassinate: { label: "Assassinate", cost: 3, needsTarget: true, claim: "shade", blockers: "target" },
  poison: { label: "Poison", cost: 2, needsTarget: true, claim: "poisoner", blockers: "target" },
  steal: { label: "Steal", cost: 0, needsTarget: true, claim: "corsair", blockers: "target" },
  waylay: { label: "Waylay", cost: 0, needsTarget: true, claim: "brigand", blockers: "target" },
  exchange: { label: "Exchange", cost: 0, needsTarget: false, claim: "envoy", blockers: "none" },
  masquerade: { label: "Masquerade", cost: 0, needsTarget: true, claim: "changeling", blockers: "none" },
};

export const ACTION_ORDER: ActionType[] = [
  "income",
  "foreignAid",
  "coup",
  "tax",
  "collect",
  "assassinate",
  "poison",
  "steal",
  "waylay",
  "exchange",
  "masquerade",
];

/** The character actions on offer with `court`, in seat order. */
export function courtActions(court: Role[]): ActionType[] {
  const roles = seatOrder(court);
  return roles.flatMap((r) => ACTION_ORDER.filter((a) => ACTIONS[a].claim === r));
}

/** Usurer's Collect with `lost` cards face up on the table. */
export function collectAmount(lost: number): number {
  return Math.min(COLLECT_MAX, COLLECT_BASE + lost);
}

/** Brigand's Waylay against a purse of `coins`. */
export function waylayAmount(coins: number): number {
  return Math.min(WAYLAY_MAX, Math.ceil(Math.max(0, coins) / 2));
}
