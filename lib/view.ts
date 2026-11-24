// What a single player is allowed to see. Hidden cards and the Court deck never leave the server.
import { availableActions, blockOptions, canChallenge, isAlive, type Flash, type Game, type LogEntry, type Phase } from "./engine";
import { SEALS_PER_PLAYER, type ActionType, type Role } from "./roles";

export interface PublicCard {
  role: Role | null; // null = face down and not yours
  revealed: boolean;
}

export interface PublicPlayer {
  id: string;
  name: string;
  coins: number;
  /** Unbroken Coup seals; public. See coupCost in lib/roles.ts. */
  seals: number;
  cards: PublicCard[];
  alive: boolean;
  isBot: boolean;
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
  /** Coup seals each player is dealt in this build (0 = none: every Coup costs 10). */
  sealsDealt: number;
  you: {
    actions: ActionType[];
    canChallenge: boolean;
    blockOptions: Role[];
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
  return {
    code: g.code,
    version: g.version,
    youId: me?.id ?? null,
    hostId: g.hostId,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      coins: p.coins,
      seals: p.seals ?? 0,
      isBot: !!p.isBot,
      alive: g.phase.type === "lobby" ? true : isAlive(p),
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
    sealsDealt: SEALS_PER_PLAYER,
    you: me
      ? {
          actions: availableActions(g, me),
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
        }
      : null,
  };
}
