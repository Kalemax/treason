// What a single player is allowed to see. Hidden cards and the Court deck never leave the server.
import { availableActions, blockOptions, canChallenge, isAlive, type Flash, type Game, type LogEntry, type Notice, type Phase } from "./engine";
import { plays, variantOf, type VariantId } from "./variant";
import type { ActionType, Role } from "./roles";
import { claimsOnShow, type ShownClaim } from "./variants/bounty";
import { hasSealRule, sealsOf } from "./variants/coups";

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
}

export type PublicPhase =
  | Exclude<Phase, { type: "exchange" }>
  | { type: "exchange"; act: Extract<Phase, { type: "exchange" }>["act"]; keepCount: number; options?: Role[] };

export interface GameView {
  code: string;
  variant: VariantId;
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
  notice: Notice | null;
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
    notice: g.notice ?? null,
    you: me
      ? {
          actions: availableActions(g, me),
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
        }
      : null,
  };
}
