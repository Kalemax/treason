// What a single player is allowed to see. Hidden cards and the Court deck never leave the server;
// what a player has privately seen (their notes) goes to that player alone.
import {
  availableActions,
  blockOptions,
  canChallenge,
  freeForAll,
  houseOf,
  isAlive,
  legalTargets,
  notesOn,
  type Flash,
  type Game,
  type LogEntry,
  type Phase,
} from "./engine";
import { ACTIONS, type ActionType, type House, type Role } from "./roles";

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
  /** Public allegiance (absent in the lobby). */
  house?: House;
}

type ExaminePhase = Extract<Phase, { type: "examine" }>;

export type PublicPhase =
  | Exclude<Phase, { type: "exchange" } | { type: "examine" }>
  | { type: "exchange"; act: Extract<Phase, { type: "exchange" }>["act"]; keepCount: number; options?: Role[] }
  /** `role` is present only in the questioning player's own view. */
  | { type: "examine"; act: ExaminePhase["act"]; cardIndex: number; role?: Role };

export interface GameView {
  code: string;
  version: number;
  youId: string | null;
  hostId: string;
  players: PublicPlayer[];
  deckCount: number;
  /** Coins in the Alms box. */
  alms: number;
  /** Everyone still in the game is in one house, so the house rule is off. */
  freeForAll: boolean;
  currentPlayerId: string | null;
  phase: PublicPhase;
  log: LogEntry[];
  lastWinnerId: string | null;
  flash: Flash | null;
  you: {
    actions: ActionType[];
    canChallenge: boolean;
    blockOptions: Role[];
    /** For each targeted action you may take: the players you may aim it at. */
    targets?: Partial<Record<ActionType, string[]>>;
    /** Face-down cards of other players you have seen (by Questioning them) and that are unchanged. */
    known?: KnownCard[];
  } | null;
}

export interface KnownCard {
  playerId: string;
  cardIndex: number;
  role: Role;
}

export function viewFor(g: Game, playerId: string | null): GameView {
  const me = g.players.find((p) => p.id === playerId) ?? null;
  const ended = g.phase.type === "ended";
  const inLobby = g.phase.type === "lobby";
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
  const actions = me ? availableActions(g, me) : [];
  const targets: Partial<Record<ActionType, string[]>> = {};
  if (me) for (const a of actions) if (ACTIONS[a].needsTarget) targets[a] = legalTargets(g, me, a).map((p) => p.id);
  const known: KnownCard[] = [];
  if (me && !ended)
    for (const p of g.players)
      if (p.id !== me.id) for (const n of notesOn(g, me.id, p.id)) known.push({ playerId: p.id, cardIndex: n.cardIndex, role: n.role });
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
      alive: inLobby ? true : isAlive(p),
      ...(inLobby || !p.house ? {} : { house: houseOf(p) }),
      cards: p.cards.map((c) => ({
        // Everyone sees all cards once the game is over.
        role: c.revealed || p.id === me?.id || ended ? c.role : null,
        revealed: c.revealed,
      })),
    })),
    deckCount: g.deck.length,
    alms: g.alms ?? 0,
    freeForAll: !inLobby && g.players.some((p) => p.house) ? freeForAll(g) : false,
    currentPlayerId: g.currentPlayerId,
    phase,
    log: g.log,
    lastWinnerId: g.lastWinnerId,
    flash: g.flash ?? null,
    you: me
      ? {
          actions,
          canChallenge: canChallenge(g, me),
          blockOptions: blockOptions(g, me),
          targets,
          known,
        }
      : null,
  };
}
