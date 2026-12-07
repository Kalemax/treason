// The Rival Court (variant "rival-court"): the seats, the court the host picks, and the rivals'
// numbers. Pure data and helpers, shared by the engine, the bots and the screens.
//
// Every game plays exactly five characters, one per seat (Coin, Blade, Shield, Hand, Whisper).
// Each seat has a classic holder and a rival; the host picks which one sits in this game's Court.
// Blocks belong to seats, so they work whichever character holds the seat. Other variants never
// read this file: their court is the classic five (ALL_ROLES) and their blocks are ACTIONS[a].blockedBy.
import { ACTIONS, type ActionType, type Role } from "../roles";
import { plays } from "../variant";

export type Seat = "coin" | "blade" | "shield" | "hand" | "whisper";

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

/** The seat each character holds. Characters from other variants hold none. */
export const SEAT_OF: Partial<Record<Role, Seat>> = Object.fromEntries(
  SEATS.flatMap((s) => [
    [SEAT_INFO[s].classic, s],
    [SEAT_INFO[s].rival, s],
  ]),
);

/** What the holder of each seat blocks, whoever that is. */
export const SEAT_BLOCKS: Record<Seat, ActionType[]> = {
  coin: ["foreignAid"],
  blade: [],
  shield: ["assassinate", "poison"],
  hand: ["steal", "waylay"],
  whisper: ["steal", "waylay"],
};

/** Blocks a character has beyond its seat's: the Castellan's Ransom turns away a Coup. */
const EXTRA_BLOCKS: Partial<Record<Role, ActionType[]>> = { castellan: ["coup"] };

/** The classic five in seat order, and the five rivals. */
export const CLASSIC_COURT: Role[] = SEATS.map((s) => SEAT_INFO[s].classic);
export const RIVAL_COURT: Role[] = SEATS.map((s) => SEAT_INFO[s].rival);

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

/** Usurer's Collect with `lost` cards face up on the table. */
export function collectAmount(lost: number): number {
  return Math.min(COLLECT_MAX, COLLECT_BASE + lost);
}

/** Brigand's Waylay against a purse of `coins`. */
export function waylayAmount(coins: number): number {
  return Math.min(WAYLAY_MAX, Math.ceil(Math.max(0, coins) / 2));
}

// ---------------------------------------------------------------- the court

/** A court with each seat's holder picked at random. */
export function randomCourt(): Role[] {
  return SEATS.map((s) => (Math.random() < 0.5 ? SEAT_INFO[s].classic : SEAT_INFO[s].rival));
}

/** True if `court` names exactly one character per seat. */
export function isValidCourt(court: unknown): court is Role[] {
  if (!Array.isArray(court) || court.length !== SEATS.length) return false;
  const seats = new Set<Seat>();
  for (const r of court) {
    const seat = typeof r === "string" ? SEAT_OF[r as Role] : undefined;
    if (!seat) return false;
    seats.add(seat);
  }
  return seats.size === SEATS.length;
}

/** The court in seat order. */
export function seatOrder(court: Role[]): Role[] {
  return SEATS.map((s) => court.find((r) => SEAT_OF[r] === s)).filter((r): r is Role => !!r);
}

/** The character holding `seat` in `court`. */
export function seatHolder(court: Role[], seat: Seat): Role {
  return court.find((r) => SEAT_OF[r] === seat) ?? SEAT_INFO[seat].classic;
}

/** True if this game (or view) plays the Rival Court. */
export function isRivalCourt(g: { variant?: string } | null | undefined): boolean {
  return plays(g, "rival-court");
}

/** The five characters in a Rival Court game, in seat order. A game without a valid court plays the classic five. */
export function courtOf(g: { court?: Role[] }): Role[] {
  return g.court && isValidCourt(g.court) ? seatOrder(g.court) : CLASSIC_COURT;
}

function roleBlocks(role: Role, action: ActionType): boolean {
  const seat = SEAT_OF[role];
  return (!!seat && SEAT_BLOCKS[seat].includes(action)) || !!EXTRA_BLOCKS[role]?.includes(action);
}

/** The characters in `court` that can block `action`, in seat order. */
export function seatBlockers(action: ActionType, court: Role[]): Role[] {
  return seatOrder(court).filter((r) => roleBlocks(r, action));
}

/** The general actions, then the court's character actions in seat order. */
export function courtActions(court: Role[]): ActionType[] {
  const general: ActionType[] = ["income", "foreignAid", "coup"];
  const all = Object.keys(ACTIONS) as ActionType[];
  return [...general, ...seatOrder(court).flatMap((r) => all.filter((a) => ACTIONS[a].claim === r && !ACTIONS[a].pair))];
}

/** The character action of `role` that is named after it (the Changeling has two Masquerades: the first). */
export function actionOf(role: Role): ActionType | undefined {
  return (Object.keys(ACTIONS) as ActionType[]).find((a) => ACTIONS[a].claim === role && !ACTIONS[a].pair);
}
