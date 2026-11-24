// What a single player is allowed to see. Hidden cards and the Court deck never leave the server.
import {
  availableActions,
  blockOptions,
  canChallenge,
  courtOf,
  isAlive,
  isPoisoned,
  type Flash,
  type Game,
  type LogEntry,
  type Phase,
  type Swap,
} from "./engine";
import type { ActionType, Role } from "./roles";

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
  /** Poisoned: pays for the antidote or loses a card at the start of their next turn. Public. */
  poisoned?: boolean;
}

/** A card of another player's that you privately know (you gave it to them in a Masquerade). */
export interface KnownCard {
  playerId: string;
  cardIndex: number;
  role: Role;
}

export type PublicPhase =
  | Exclude<Phase, { type: "exchange" }>
  | { type: "exchange"; act: Extract<Phase, { type: "exchange" }>["act"]; keepCount: number; options?: Role[] };

export interface GameView {
  code: string;
  version: number;
  youId: string | null;
  hostId: string;
  players: PublicPlayer[];
  deckCount: number;
  currentPlayerId: string | null;
  phase: PublicPhase;
  log: LogEntry[];
  lastWinnerId: string | null;
  flash: Flash | null;
  /** The five characters in play, in seat order. */
  court: Role[];
  you: {
    actions: ActionType[];
    canChallenge: boolean;
    blockOptions: Role[];
    /** Cards of other players you privately know. Yours alone. */
    known?: KnownCard[];
    /** Your latest Masquerade, as you saw it. */
    swap?: Swap;
  } | null;
}

export function viewFor(g: Game, playerId: string | null): GameView {
  const me = g.players.find((p) => p.id === playerId) ?? null;
  const ended = g.phase.type === "ended";
  let phase: PublicPhase = g.phase;
  if (g.phase.type === "exchange") {
    const { act, keepCount, options } = g.phase;
    phase = { type: "exchange", act, keepCount, ...(act.actorId === me?.id ? { options } : {}) };
  }
  const known: KnownCard[] = me
    ? (g.notes ?? []).filter((n) => n.viewer === me.id).map((n) => ({ playerId: n.subject, cardIndex: n.cardIndex, role: n.role }))
    : [];
  const swap = me ? g.swaps?.[me.id] : undefined;
  return {
    code: g.code,
    version: g.version,
    youId: me?.id ?? null,
    hostId: g.hostId,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      coins: p.coins,
      isBot: !!p.isBot,
      alive: g.phase.type === "lobby" ? true : isAlive(p),
      ...(isPoisoned(g, p.id) ? { poisoned: true } : {}),
      cards: p.cards.map((c) => ({
        // Everyone sees all cards once the game is over.
        role: c.revealed || p.id === me?.id || ended ? c.role : null,
        revealed: c.revealed,
      })),
    })),
    deckCount: g.deck.length,
    currentPlayerId: g.currentPlayerId,
    phase,
    log: g.log,
    lastWinnerId: g.lastWinnerId,
    flash: g.flash ?? null,
    court: courtOf(g),
    you: me
      ? {
          actions: availableActions(g, me),
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
          ...(known.length ? { known } : {}),
          ...(swap ? { swap } : {}),
        }
      : null,
  };
}
