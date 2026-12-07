// What a single player is allowed to see. Hidden cards and the Court deck never leave the server;
// in Rose & Thorn, what a player has privately seen goes to that player alone (if at all).
import { availableActions, blockOptions, canChallenge, isAlive, isPoisoned, type Flash, type Game, type LogEntry, type Notice, type Phase, type Swap } from "./engine";
import { isRivalCourt } from "./variants/rivalCourt";
import { courtRoles } from "./rules";
import { plays, variantOf, type VariantId } from "./variant";
import { ACTIONS, type ActionType, type Role } from "./roles";
import { claimsOnShow, type ShownClaim } from "./variants/bounty";
import { hasSealRule, sealsOf } from "./variants/coups";
import { confessorReworked, freeForAll, houseOf, legalTargets, notesOn, rosesAndThorns, type House } from "./variants/roseThorn";

export interface PublicCard {
  role: Role | null; // null = face down and not yours
  revealed: boolean;
}

export interface PublicPlayer {
  id: string;
  name: string;
  coins: number;
  cards: PublicCard[];
  alive: boolean;
  isBot: boolean;
  /** Walked out of the game. */
  left?: boolean;
  /**
   * Bounty games only: the claims this player made (by action or block) that stood unchallenged
   * since their hand last changed, with how many times. Every entry comes from a public claim, so
   * anyone watching could keep the same tally; it is the only part of the table memory sent out.
   */
  claimed?: ShownClaim[];
  /** Sealed / Costly Coups only: unbroken Coup seals (public). See lib/variants/coups.ts. */
  seals?: number;
  /** The Rival Court: poisoned, so pays for the antidote or loses a card at the start of their next turn. Public. */
  poisoned?: boolean;
  /** Rose & Thorn: public allegiance (absent in the lobby). */
  house?: House;
}

/** A face-down card of another player's that you privately know (The Rival Court: you handed it over in a Masquerade; reworked Confessor: you saw it). */
export interface KnownCard {
  playerId: string;
  cardIndex: number;
  role: Role;
}

type ExaminePhase = Extract<Phase, { type: "examine" }>;

export type PublicPhase =
  | Exclude<Phase, { type: "exchange" } | { type: "examine" }>
  | { type: "exchange"; act: Extract<Phase, { type: "exchange" }>["act"]; keepCount: number; options?: Role[] }
  /** Rose & Thorn: `role` is present only in the questioning player's own view. */
  | { type: "examine"; act: ExaminePhase["act"]; cardIndex: number; role?: Role };

export interface GameView {
  code: string;
  variant: VariantId;
  version: number;
  youId: string | null;
  hostId: string;
  players: PublicPlayer[];
  deckCount: number;
  /** Rose & Thorn: coins in the Alms box. */
  alms?: number;
  /** Rose & Thorn: everyone still in the game is in one house, so the house rule is off. */
  freeForAll?: boolean;
  currentPlayerId: string | null;
  phase: PublicPhase;
  log: LogEntry[];
  lastWinnerId: string | null;
  flash: Flash | null;
  notice: Notice | null;
  /** The Rival Court: the five characters in play, in seat order. Only in that variant. */
  court?: Role[];
  you: {
    actions: ActionType[];
    canChallenge: boolean;
    blockOptions: Role[];
    /** Cards of other players you privately know (The Rival Court: Masquerades; reworked Confessor: Questions). Yours alone. */
    known?: KnownCard[];
    /** The Rival Court: your latest Masquerade, as you saw it. */
    swap?: Swap;
    /** Rose & Thorn: for each targeted action you may take, the players you may aim it at. */
    targets?: Partial<Record<ActionType, string[]>>;
  } | null;
}

export function viewFor(g: Game, playerId: string | null): GameView {
  const me = g.players.find((p) => p.id === playerId) ?? null;
  const ended = g.phase.type === "ended";
  const inLobby = g.phase.type === "lobby";
  const rt = rosesAndThorns(g);
  let phase: PublicPhase;
  if (g.phase.type === "exchange") {
    const { act, keepCount, options } = g.phase;
    phase = { type: "exchange", act, keepCount, ...(act.actorId === me?.id ? { options } : {}) };
  } else if (g.phase.type === "examine") {
    const { act, cardIndex, role } = g.phase;
    phase = { type: "examine", act, cardIndex, ...(act.actorId === me?.id ? { role } : {}) };
  } else {
    phase = g.phase;
  }
  // The Rival Court: each player sees only their own private notes and Masquerade.
  const known: KnownCard[] = me
    ? (g.maskNotes ?? []).filter((n) => n.viewer === me.id).map((n) => ({ playerId: n.subject, cardIndex: n.cardIndex, role: n.role }))
    : [];
  const swap = me ? g.swaps?.[me.id] : undefined;
  const actions = me ? availableActions(g, me) : [];
  return {
    code: g.code,
    variant: variantOf(g).id,
    version: g.version,
    youId: me?.id ?? null,
    hostId: g.hostId,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      coins: p.coins,
      isBot: !!p.isBot,
      ...(p.left ? { left: true } : {}),
      ...(plays(g, "bounty") ? { claimed: g.phase.type === "lobby" ? [] : claimsOnShow(g.dossiers?.[p.id]) } : {}),
      ...(hasSealRule(g) ? { seals: sealsOf(p) } : {}),
      alive: g.phase.type === "lobby" ? true : isAlive(p),
      ...(isPoisoned(g, p.id) ? { poisoned: true } : {}),
      ...(rt && !inLobby && p.house ? { house: houseOf(p) } : {}),
      cards: p.cards.map((c) => ({
        // Everyone sees all cards once the game is over.
        role: c.revealed || p.id === me?.id || ended ? c.role : null,
        revealed: c.revealed,
      })),
    })),
    deckCount: g.deck.length,
    ...(rt ? { alms: g.alms ?? 0, freeForAll: !inLobby && g.players.some((p) => p.house) ? freeForAll(g) : false } : {}),
    currentPlayerId: g.currentPlayerId,
    phase,
    log: g.log,
    lastWinnerId: g.lastWinnerId,
    flash: g.flash ?? null,
    notice: g.notice ?? null,
    ...(isRivalCourt(g) ? { court: courtRoles(g) } : {}),
    you: me
      ? {
          actions,
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
          ...(swap ? { swap } : {}),
          ...(rt ? { targets: targetsFor(g, me.id, actions) } : {}),
          ...(confessorReworked(g) ? { known: knownBy(g, me.id, ended) } : known.length ? { known } : {}),
        }
      : null,
  };
}

/** Rose & Thorn: for each targeted action `playerId` may take, who the house rule lets them aim it at. */
function targetsFor(g: Game, playerId: string, actions: ActionType[]): Partial<Record<ActionType, string[]>> {
  const me = g.players.find((p) => p.id === playerId)!;
  const out: Partial<Record<ActionType, string[]>> = {};
  for (const a of actions) if (ACTIONS[a].needsTarget) out[a] = legalTargets(g, me, a).map((p) => p.id);
  return out;
}

/** Reworked Confessor: the unchanged cards of others that `playerId` has seen. Dropped at the end, when every hand is face up. */
function knownBy(g: Game, playerId: string, ended: boolean): KnownCard[] {
  const known: KnownCard[] = [];
  if (ended) return known;
  for (const p of g.players)
    if (p.id !== playerId) for (const n of notesOn(g, playerId, p.id)) known.push({ playerId: p.id, cardIndex: n.cardIndex, role: n.role });
  return known;
}
