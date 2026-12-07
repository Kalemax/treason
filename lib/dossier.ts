// Table memory: what everyone at the table could have noticed about each player. The engine
// records it as the game unfolds and the bots (lib/bots.ts) reason from it. It only ever holds
// public information, never a hidden card, so a bot knows nothing a watchful human wouldn't.
import type { Role } from "./roles";

export interface Dossier {
  /**
   * Per character: how strongly this player's public behaviour suggests they hold it, as
   * log-odds on top of plain card counting (positive = probably holds it).
   */
  lean: Partial<Record<Role, number>>;
  /** Claims that went unchallenged since this player's hand last changed. */
  stood: Partial<Record<Role, number>>;
  /** Claims by other players that this one could have challenged. */
  faced: number;
  /** Challenges this player has made. */
  challenged: number;
  /** Times this player was caught bluffing. */
  caught: number;
  /** Times this player was challenged and proved the claim. */
  proven: number;
  /**
   * Rose & Thorn: characters the whole table has worked out this player holds face down (for
   * instance caught pilfering with a Magnate and gave up the other card). Cleared when the hand changes.
   */
  holds?: Role[];
  /** Rose & Thorn: times this player has paid to change a house (Defect or Sway). */
  conversions?: number;
}

interface HasDossiers {
  dossiers?: Record<string, Dossier>;
}

const LEAN_MAX = 1.8;
const LEAN_MIN = -4;

export function emptyDossier(): Dossier {
  return { lean: {}, stood: {}, faced: 0, challenged: 0, caught: 0, proven: 0 };
}

export function dossierOf(g: HasDossiers, playerId: string): Dossier {
  g.dossiers ??= {};
  return (g.dossiers[playerId] ??= emptyDossier());
}

function nudge(d: Dossier, role: Role, by: number) {
  d.lean[role] = Math.max(LEAN_MIN, Math.min(LEAN_MAX, (d.lean[role] ?? 0) + by));
}

/** A claim was made that `playerIds` were free to challenge. */
export function noteFaced(g: HasDossiers, playerIds: string[]) {
  for (const id of playerIds) dossierOf(g, id).faced += 1;
}

export function noteChallenge(g: HasDossiers, playerId: string) {
  dossierOf(g, playerId).challenged += 1;
}

/** A claim went through without anyone challenging it. */
export function noteStood(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  const times = d.stood[role] ?? 0;
  d.stood[role] = times + 1;
  // The first unchallenged claim says the most; repeating it adds a little each time.
  nudge(d, role, times === 0 ? 0.8 : 0.3);
}

/**
 * A claim of any one of `roles` went through unchallenged. Naming one character counts as a
 * claim of it; a block that claims "this or that" says less about each.
 */
export function noteStoodAny(g: HasDossiers, playerId: string, roles: Role[]) {
  if (roles.length === 1) return noteStood(g, playerId, roles[0]);
  const d = dossierOf(g, playerId);
  for (const r of roles) nudge(d, r, 0.8 / roles.length);
}

/** Challenged and proved it: the card went back to the Court, so the slate is clean. */
export function noteProven(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  d.proven += 1;
  delete d.lean[role];
  delete d.stood[role];
  dropHeld(d, role);
  // The replacement card could be anything, including a character they were known to lack.
  for (const r of Object.keys(d.lean) as Role[]) if ((d.lean[r] ?? 0) < 0) d.lean[r] = (d.lean[r] ?? 0) * 0.6;
}

/** Challenged and could not prove it: they hold none of `roles` (a block can claim several). */
export function noteCaught(g: HasDossiers, playerId: string, roles: Role | Role[]) {
  const d = dossierOf(g, playerId);
  d.caught += 1;
  for (const role of Array.isArray(roles) ? roles : [roles]) {
    d.lean[role] = LEAN_MIN;
    delete d.stood[role];
  }
}

/**
 * Took a hit that one of `roles` would have blocked, and let it happen. Doing so again says
 * little more than the first time did, so the read never sinks far below one such tell.
 */
export function noteDeclinedBlock(g: HasDossiers, playerId: string, roles: Role[], weight: number) {
  const d = dossierOf(g, playerId);
  const floor = -Math.max(weight, 0.4);
  for (const r of roles) {
    const lean = d.lean[r] ?? 0;
    if (lean > floor) d.lean[r] = Math.max(floor, lean - weight);
  }
}

/** Swapped cards with the Court: older reads are worth much less. */
export function noteHandChanged(g: HasDossiers, playerId: string) {
  const d = dossierOf(g, playerId);
  for (const r of Object.keys(d.lean) as Role[]) d.lean[r] = (d.lean[r] ?? 0) * 0.35;
  d.stood = {};
  delete d.holds;
}

/** Lost a card face up. If they had been claiming it, that claim is now accounted for. */
export function noteLost(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  if ((d.lean[role] ?? 0) > 0) delete d.lean[role];
  delete d.stood[role];
  dropHeld(d, role);
}

// ---------- Rose & Thorn ----------

/**
 * One card (of `cards` face down) was swapped with the Court, unseen: reads fade, but less
 * than after a full exchange, since the other card is still what it was.
 */
export function noteCardChanged(g: HasDossiers, playerId: string, cards: number) {
  if (cards <= 1) return noteHandChanged(g, playerId);
  const d = dossierOf(g, playerId);
  for (const r of Object.keys(d.lean) as Role[]) d.lean[r] = (d.lean[r] ?? 0) * 0.6;
  delete d.holds;
}

/**
 * An inverted claim ("I hold no `role`") went through unchallenged: a fair hint they lack it,
 * and it undoes any story of holding it.
 */
export function noteDenied(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  delete d.stood[role];
  d.lean[role] = Math.max(LEAN_MIN, Math.min(0, d.lean[role] ?? 0) - 0.7);
}

/**
 * A Denounce named `role` and missed: the whole table now knows this player held none of it at
 * that moment. The strongest negative read there is; it fades like any other when the hand changes.
 */
export function noteCleared(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  d.lean[role] = LEAN_MIN;
  delete d.stood[role];
  dropHeld(d, role);
}

/** The table now knows for certain this player holds `role` face down. */
export function noteHolds(g: HasDossiers, playerId: string, role: Role) {
  const d = dossierOf(g, playerId);
  d.lean[role] = LEAN_MAX;
  (d.holds ??= []).push(role);
}

/** Paid to change a house. */
export function noteConversion(g: HasDossiers, playerId: string) {
  const d = dossierOf(g, playerId);
  d.conversions = (d.conversions ?? 0) + 1;
}

function dropHeld(d: Dossier, role: Role) {
  if (!d.holds) return;
  const i = d.holds.indexOf(role);
  if (i >= 0) d.holds.splice(i, 1);
  if (!d.holds.length) delete d.holds;
}
