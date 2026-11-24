// What a single player is allowed to see. Hidden cards and the Court deck never leave the server.
import { availableActions, blockOptions, canChallenge, isAlive, type Flash, type Game, type LogEntry, type Phase } from "./engine";
import { ALL_ROLES, type ActionType, type Role } from "./roles";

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
  /**
   * Characters this player has claimed (by action or block) without being challenged since their
   * hand last changed, with how many times. Every entry comes from a public claim, so anyone
   * watching could keep the same tally; it is the only part of the table memory sent out.
   */
  claimed: Partial<Record<Role, number>>;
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
      isBot: !!p.isBot,
      alive: g.phase.type === "lobby" ? true : isAlive(p),
      claimed: g.phase.type === "lobby" ? {} : claimedBy(g, p.id),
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
    you: me
      ? {
          actions: availableActions(g, me),
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
        }
      : null,
  };
}

/** A copy of the player's unchallenged claims (lib/dossier.ts `stood`), in character order. */
function claimedBy(g: Game, playerId: string): Partial<Record<Role, number>> {
  const stood = g.dossiers?.[playerId]?.stood ?? {};
  const out: Partial<Record<Role, number>> = {};
  for (const r of ALL_ROLES) if ((stood[r] ?? 0) > 0) out[r] = stood[r];
  return out;
}
