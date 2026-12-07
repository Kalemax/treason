// Pure game engine. Runs only on the server; clients see a filtered view (lib/view.ts).
import {
  ACTIONS,
  COPIES_PER_ROLE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MUST_COUP_AT,
  ROLES,
  STARTING_COINS,
  type ActionType,
  type Role,
} from "./roles";
import {
  noteCaught,
  noteChallenge,
  noteDeclinedBlock,
  noteFaced,
  noteHandChanged,
  noteLost,
  noteProven,
  noteStood,
  noteStoodAny,
  type Dossier,
} from "./dossier";
import { isVariantId, type VariantId } from "./variant";
import { breakSeal, dealSeals, hasSealRule } from "./variants/coups";
import { actionsInPlay, blockersOf, blockScope, costOf, courtRoles } from "./rules";
import { refundIfBlocked, spoilsFor } from "./variants/shade";
import { bountyFor, bountySplit, bountyText } from "./variants/bounty";
import { EXCHANGE_DRAW, STEAL_AMOUNT, TAKE_AMOUNT, pairBlockOf, pairName, pairProof } from "./variants/twins";

export interface Card {
  role: Role;
  revealed: boolean;
}

/** A bot's temperament, rolled when it joins so no two play quite alike. Both run about -1..1. */
export interface Persona {
  /** Appetite for bluffing. */
  nerve: number;
  /** Readiness to call a bluff. */
  doubt: number;
}

export interface Player {
  id: string;
  name: string;
  token: string;
  coins: number;
  cards: Card[];
  joinedAt?: number;
  isBot?: boolean;
  persona?: Persona;
  /** Walked out of a game in progress: exiled, and never waited on again. */
  left?: boolean;
  /** Sealed / Costly Coups: unbroken Coup seals (public). Missing = none, or no seal rule. */
  seals?: number;
}

/** A card shown publicly to prove a claim, before it is shuffled back into the Court. */
export interface Flash {
  id: number;
  playerId: string;
  role: Role;
  /** How many were shown: 2 when a pair claim (Twins) was proven. Absent means 1. */
  count?: number;
}

export interface Act {
  type: ActionType;
  actorId: string;
  targetId?: string;
  /** Target already chose "allow" before a challenge interrupted the window. */
  targetDeclinedBlock?: boolean;
}

export interface Block {
  blockerId: string;
  /** The character named first in the claim (used for its art and colour). */
  role: Role;
  /**
   * Every character the block claims. A block claims any one of the characters that can block the
   * action (Corsair or Envoy against a Steal): the blocker never has to say which. Missing on
   * blocks saved before this existed, which claim `role` alone.
   */
  anyOf?: Role[];
  /** Twins: the blocker claims two of one of these characters (Bulwark), not one. */
  pair?: boolean;
}

export type Next =
  | { kind: "endTurn" }
  | { kind: "continueAction"; act: Act }
  | { kind: "resolveAction"; act: Act };

export type Phase =
  | { type: "lobby" }
  | { type: "action" }
  | { type: "respondAction"; act: Act; awaiting: string[]; challengeAllowed: boolean }
  | { type: "respondBlock"; act: Act; block: Block; awaiting: string[] }
  | {
      type: "challengeDefense";
      act: Act;
      block?: Block;
      challengerId: string;
      defenderId: string;
      claimedRole: Role;
      /** Showing any of these proves the claim (a block claims any of its blockers). */
      anyOf?: Role[];
      /** Twins: two of one of them were claimed, and only showing both proves it. */
      pair?: boolean;
    }
  | {
      type: "loseInfluence";
      playerId: string;
      reason: string;
      next: Next;
      /** Who takes this player's coins if this card is their last (Sharper Shade with Spoils). */
      spoilsTo?: string;
    }
  | { type: "exchange"; act: Act; options: Role[]; keepCount: number }
  | { type: "ended"; winnerId: string };

export interface LogEntry {
  id: number;
  text: string;
}

/** A one-off announcement for the top of everyone's screen (a player walking out). */
export interface Notice {
  id: number;
  text: string;
}

export interface Game {
  code: string;
  /** The rule set (lib/variant.ts). Missing on games saved before variants existed: the base game. */
  variant?: VariantId;
  version: number;
  hostId: string;
  players: Player[];
  deck: Role[];
  currentPlayerId: string | null;
  phase: Phase;
  log: LogEntry[];
  logSeq: number;
  lastWinnerId: string | null;
  createdAt: number;
  /** When the current lobby opened (creation or rematch); grace period for presence. */
  lobbySince?: number;
  flash?: Flash | null;
  /** When waiting bots should next act (set on save; see lib/bots.ts). */
  botDueAt?: number | null;
  /** Public table memory the bots read from (see lib/dossier.ts). Never sent to clients. */
  dossiers?: Record<string, Dossier>;
  /** Latest announcement for every screen (see Notice). */
  notice?: Notice | null;
}

export type Move =
  | { type: "start" }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  | { type: "setVariant"; variant: VariantId }
  | { type: "addBot" }
  | { type: "rematch" }
  | { type: "action"; action: ActionType; targetId?: string }
  | { type: "pass" }
  | { type: "challenge" }
  | { type: "block"; role?: Role }
  | { type: "reveal"; cardIndex: number }
  | { type: "exchange"; keep: number[] };

export class GameError extends Error {}

const LOG_LIMIT = 150;

// ---------- helpers ----------

export function randomId(len = 16): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += chars[b % chars.length];
  return out;
}

/** A uniform random integer in [0, n), from the system's cryptographic generator. */
export function randomInt(n: number): number {
  if (n <= 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

/** Fisher-Yates, in place. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Draws `n` cards (fewer if the Court runs short) from a freshly shuffled Court. */
export function drawFromCourt(g: Game, n: number): Role[] {
  shuffle(g.deck);
  return g.deck.splice(0, Math.min(n, g.deck.length));
}

/** Returns cards to the Court and shuffles it, so nobody can track where they went. */
export function returnToCourt(g: Game, roles: Role[]): void {
  g.deck.push(...roles);
  shuffle(g.deck);
}

export function getPlayer(g: Game, id: string | undefined | null): Player {
  const p = g.players.find((x) => x.id === id);
  if (!p) throw new GameError("Unknown player");
  return p;
}

export function isAlive(p: Player): boolean {
  return p.cards.some((c) => !c.revealed);
}

export function influence(p: Player): number {
  return p.cards.filter((c) => !c.revealed).length;
}

function alivePlayers(g: Game): Player[] {
  return g.players.filter(isAlive);
}

function roleName(r: Role): string {
  return ROLES[r].name;
}

/** "Corsair or Envoy": the characters a claim names. */
export function claimName(roles: Role[]): string {
  const names = roles.map(roleName);
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/** The characters that prove a challenged claim. */
export function provenBy(c: { claimedRole: Role; anyOf?: Role[] }): Role[] {
  return c.anyOf?.length ? c.anyOf : [c.claimedRole];
}

function log(g: Game, text: string) {
  g.logSeq += 1;
  g.log.push({ id: g.logSeq, text });
  if (g.log.length > LOG_LIMIT) g.log.splice(0, g.log.length - LOG_LIMIT);
}

// ---------- lifecycle ----------

export function createGame(code: string, hostName: string, variant: VariantId = "base"): { game: Game; player: Player } {
  const player = newPlayer(hostName);
  const game: Game = {
    code,
    variant: isVariantId(variant) ? variant : "base",
    version: 0,
    hostId: player.id,
    players: [player],
    deck: [],
    currentPlayerId: null,
    phase: { type: "lobby" },
    log: [],
    logSeq: 0,
    lastWinnerId: null,
    createdAt: Date.now(),
    lobbySince: Date.now(),
  };
  log(game, `${player.name} created the game.`);
  return { game, player };
}

function newPlayer(name: string): Player {
  const clean = name.trim().slice(0, 20);
  if (!clean) throw new GameError("Enter a name");
  return { id: randomId(10), name: clean, token: randomId(32), coins: 0, cards: [], joinedAt: Date.now() };
}

/** Removes a player from the lobby, handing the host role on if needed. */
export function removeFromLobby(g: Game, playerId: string, how: string): void {
  const p = getPlayer(g, playerId);
  g.players = g.players.filter((x) => x.id !== playerId);
  log(g, `${p.name} ${how}.`);
  if (g.hostId === playerId && g.players.length > 0) {
    const next = g.players.find((x) => !x.isBot) ?? g.players[0];
    g.hostId = next.id;
    log(g, `${next.name} is now the host.`);
  }
}

const BOT_NAMES = ["Ada", "Bishop", "Cobalt", "Dex", "Echo", "Ferro", "Gizmo", "Hex", "Ion", "Jinx"];

export function addBot(g: Game): Player {
  if (g.phase.type !== "lobby") throw new GameError("Bots can only be added in the lobby");
  if (g.players.length >= MAX_PLAYERS) throw new GameError(`Games are limited to ${MAX_PLAYERS} players`);
  const taken = new Set(g.players.map((p) => p.name.toLowerCase()));
  const base = BOT_NAMES.find((n) => !taken.has(`${n} bot`.toLowerCase())) ?? `Bot${g.players.length + 1}`;
  const p = newPlayer(`${base} Bot`);
  p.isBot = true;
  p.persona = { nerve: Math.random() * 1.6 - 0.8, doubt: Math.random() * 1.6 - 0.8 };
  g.players.push(p);
  log(g, `${p.name} joined.`);
  return p;
}

/** Lobby players who haven't polled for this long are dropped (closed tab, lost connection). */
export const LOBBY_IDLE_MS = 30_000;

/** Ids of lobby players whose last poll (by token) is older than LOBBY_IDLE_MS. */
export function idleLobbyPlayers(g: Game, lastSeen: Record<string, number>, now = Date.now()): string[] {
  if (g.phase.type !== "lobby") return [];
  return g.players
    .filter((p) => !p.isBot)
    .filter((p) => now - Math.max(lastSeen[p.token] ?? 0, p.joinedAt ?? 0, g.lobbySince ?? 0) > LOBBY_IDLE_MS)
    .map((p) => p.id);
}

export function joinGame(g: Game, name: string): Player {
  if (g.phase.type !== "lobby") throw new GameError("That game has already started");
  if (g.players.length >= MAX_PLAYERS) throw new GameError(`Games are limited to ${MAX_PLAYERS} players`);
  const p = newPlayer(name);
  if (g.players.some((x) => x.name.toLowerCase() === p.name.toLowerCase()))
    throw new GameError("That name is taken in this game");
  g.players.push(p);
  log(g, `${p.name} joined.`);
  return p;
}

function startGame(g: Game) {
  if (g.players.length < MIN_PLAYERS) throw new GameError(`Need at least ${MIN_PLAYERS} players`);
  const deck: Role[] = [];
  for (const r of courtRoles(g)) for (let i = 0; i < COPIES_PER_ROLE; i++) deck.push(r);
  shuffle(deck);
  g.notice = null;
  for (const p of g.players) {
    delete p.left;
    p.coins = STARTING_COINS;
    dealSeals(g, p);
    p.cards = [
      { role: deck.pop()!, revealed: false },
      { role: deck.pop()!, revealed: false },
    ];
  }
  g.deck = deck;
  g.dossiers = {};
  // The winner of the last game starts; otherwise pick at random.
  const starter =
    g.players.find((p) => p.id === g.lastWinnerId) ?? g.players[randomInt(g.players.length)];
  g.currentPlayerId = starter.id;
  if (g.players.length === 2) starter.coins = 1;
  g.phase = { type: "action" };
  log(g, `The game begins. ${starter.name} goes first.`);
}

// ---------- move dispatch ----------

export function applyMove(g: Game, playerId: string, move: Move): void {
  const me = getPlayer(g, playerId);
  const phase = g.phase;

  switch (move.type) {
    case "start":
      if (phase.type !== "lobby") throw new GameError("Game already started");
      if (playerId !== g.hostId) throw new GameError("Only the host can start");
      startGame(g);
      return;

    case "leave":
      if (phase.type === "lobby") return removeFromLobby(g, playerId, "left");
      return leaveGame(g, me);

    case "setVariant":
      if (phase.type !== "lobby") throw new GameError("The rules can only be changed in the lobby");
      if (playerId !== g.hostId) throw new GameError("Only the host can change the rules");
      if (!isVariantId(move.variant)) throw new GameError("Unknown rule set");
      g.variant = move.variant;
      return;

    case "kick":
      if (phase.type !== "lobby") throw new GameError("Players can only be kicked from the lobby");
      if (playerId !== g.hostId) throw new GameError("Only the host can kick players");
      if (move.playerId === playerId) throw new GameError("You can't kick yourself");
      removeFromLobby(g, move.playerId, "was kicked by the host");
      return;

    case "addBot":
      if (phase.type !== "lobby") throw new GameError("Bots can only be added in the lobby");
      if (playerId !== g.hostId) throw new GameError("Only the host can add bots");
      addBot(g);
      return;

    case "rematch":
      if (phase.type !== "ended") throw new GameError("The game hasn't ended");
      if (playerId !== g.hostId) throw new GameError("Only the host can start a rematch");
      for (const p of g.players) {
        p.cards = [];
        p.coins = 0;
      }
      g.deck = [];
      g.currentPlayerId = null;
      g.flash = null;
      g.notice = null;
      // Anyone who walked out of the game does not come back for the rematch.
      for (const p of g.players.filter((x) => x.left && !x.isBot)) removeFromLobby(g, p.id, "is gone");
      g.lobbySince = Date.now();
      g.phase = { type: "lobby" };
      log(g, "Back to the lobby for a rematch.");
      return;

    case "action":
      return declareAction(g, me, move.action, move.targetId);

    case "pass":
      return pass(g, me);

    case "challenge":
      return challenge(g, me);

    case "block":
      return block(g, me, move.role);

    case "reveal":
      return reveal(g, me, move.cardIndex);

    case "exchange":
      return finishExchange(g, me, move.keep);
  }
  throw new GameError("Unknown move");
}

// ---------- actions ----------

export function availableActions(g: Game, p: Player): ActionType[] {
  if (g.phase.type !== "action" || g.currentPlayerId !== p.id) return [];
  if (p.coins >= MUST_COUP_AT) return ["coup"];
  // A pair claim (Twins) needs two face-down cards.
  return actionsInPlay(g).filter((a) => p.coins >= costOf(g, a, p) && (!ACTIONS[a].pair || influence(p) >= 2));
}

function declareAction(g: Game, me: Player, type: ActionType, targetId?: string): void {
  if (g.phase.type !== "action") throw new GameError("Not the time to take an action");
  if (g.currentPlayerId !== me.id) throw new GameError("It's not your turn");
  const info = ACTIONS[type];
  if (!info) throw new GameError("Unknown action");
  if (!availableActions(g, me).includes(type)) {
    if (me.coins >= MUST_COUP_AT) throw new GameError(`With ${MUST_COUP_AT}+ coins you must Coup`);
    if (type === "coup" && hasSealRule(g)) throw new GameError(`A Coup costs you ${costOf(g, type, me)} coins`);
    throw new GameError("You can't afford that");
  }

  const act: Act = { type, actorId: me.id };
  let target: Player | undefined;
  if (info.needsTarget) {
    target = g.players.find((p) => p.id === targetId);
    if (!target || target.id === me.id || !isAlive(target)) throw new GameError("Choose a valid target");
    act.targetId = target.id;
  }

  const cost = costOf(g, type, me);
  me.coins -= cost;
  // Sealed Coups: a Coup at the sealed price breaks one of the actor's seals.
  const sealed = type === "coup" && breakSeal(g, me);

  const t = target?.name;
  const desc: Record<ActionType, string> = {
    income: `${me.name} takes Income (+1).`,
    foreignAid: `${me.name} attempts Foreign Aid.`,
    coup: sealed
      ? `${me.name} breaks their seal, pays ${cost} and launches a Coup against ${t}.`
      : `${me.name} pays ${cost} and launches a Coup against ${t}.`,
    tax: `${me.name} claims Magnate to collect Tax.`,
    assassinate: `${me.name} claims Shade and pays 3 to assassinate ${t}.`,
    steal: `${me.name} claims Corsair to steal from ${t}.`,
    exchange: `${me.name} claims Envoy to exchange with the Court.`,
    windfall: `${me.name} claims two Magnates for a Windfall.`,
    ambush: `${me.name} claims two Shades and pays 3 to ambush ${t}.`,
    plunder: `${me.name} claims two Corsairs to plunder ${t}.`,
    grandExchange: `${me.name} claims two Envoys for a Grand Exchange.`,
  };
  log(g, desc[type]);

  if (!info.claim && blockScope(g, type) === "none") {
    // Income and Coup cannot be challenged or blocked.
    return resolveAction(g, act);
  }
  // Twins: nobody can challenge a Coup, but its target may answer it with Bulwark.
  if (!info.claim && blockScope(g, type) === "target") return continueAction(g, act);

  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  if (info.claim) noteFaced(g, others);
  g.phase = { type: "respondAction", act, awaiting: others, challengeAllowed: !!info.claim };
}

/** Called after an action's claim has survived (or skipped) the challenge stage. */
function continueAction(g: Game, act: Act): void {
  if (blockScope(g, act.type) === "target" && act.targetId && !act.targetDeclinedBlock) {
    const target = getPlayer(g, act.targetId);
    if (isAlive(target) && canClaimBlock(g, act.type, target)) {
      g.phase = { type: "respondAction", act, awaiting: [target.id], challengeAllowed: false };
      return;
    }
  }
  resolveAction(g, act);
}

/** Whether `p` could claim a block of `type` at all: a pair block (Twins) needs two cards. */
function canClaimBlock(g: Game, type: ActionType, p: Player): boolean {
  return !pairBlockOf(g, type) || influence(p) >= 2;
}

function resolveAction(g: Game, act: Act): void {
  const actor = getPlayer(g, act.actorId);
  // An action dies with the one who took it (they were exiled, or walked out, along the way).
  if (!isAlive(actor)) return endTurn(g);
  const target = act.targetId ? getPlayer(g, act.targetId) : undefined;
  switch (act.type) {
    case "income":
      actor.coins += 1;
      return endTurn(g);
    case "foreignAid":
      actor.coins += 2;
      log(g, `${actor.name} collects Foreign Aid (+2).`);
      return endTurn(g);
    case "tax":
      actor.coins += 3;
      log(g, `${actor.name} collects Tax (+3).`);
      return endTurn(g);
    case "steal": {
      const amount = target && isAlive(target) ? Math.min(2, target.coins) : 0;
      if (target) target.coins -= amount;
      actor.coins += amount;
      log(g, `${actor.name} steals ${amount} coin${amount === 1 ? "" : "s"}${target ? ` from ${target.name}` : ""}.`);
      return endTurn(g);
    }
    case "assassinate":
    case "coup":
      if (target && isAlive(target)) {
        return loseInfluence(
          g,
          target,
          act.type === "coup" ? `${actor.name} launched a Coup against you.` : `${actor.name} assassinated you.`,
          { kind: "endTurn" },
          spoilsFor(g, act, target.id),
        );
      }
      return endTurn(g);
    case "exchange": {
      const drawn = drawFromCourt(g, 2);
      const hand = actor.cards.filter((c) => !c.revealed).map((c) => c.role);
      g.phase = { type: "exchange", act, options: [...hand, ...drawn], keepCount: hand.length };
      return;
    }
    // Twins: the pair powers.
    case "windfall":
      actor.coins += TAKE_AMOUNT.windfall!;
      log(g, `${actor.name} collects a Windfall (+${TAKE_AMOUNT.windfall}).`);
      return endTurn(g);
    case "plunder": {
      const amount = target && isAlive(target) ? Math.min(STEAL_AMOUNT.plunder!, target.coins) : 0;
      if (target) target.coins -= amount;
      actor.coins += amount;
      log(g, `${actor.name} plunders ${amount} coin${amount === 1 ? "" : "s"}${target ? ` from ${target.name}` : ""}.`);
      return endTurn(g);
    }
    case "ambush":
      if (target && isAlive(target)) return loseInfluence(g, target, `${actor.name} ambushed you.`, { kind: "endTurn" });
      return endTurn(g);
    case "grandExchange": {
      const drawn = drawFromCourt(g, EXCHANGE_DRAW.grandExchange!);
      const hand = actor.cards.filter((c) => !c.revealed).map((c) => c.role);
      g.phase = { type: "exchange", act, options: [...hand, ...drawn], keepCount: hand.length };
      return;
    }
  }
}

function finishExchange(g: Game, me: Player, keep: number[]): void {
  const phase = g.phase;
  if (phase.type !== "exchange" || phase.act.actorId !== me.id) throw new GameError("You aren't exchanging");
  const unique = [...new Set(keep)];
  if (unique.length !== phase.keepCount || unique.some((i) => !Number.isInteger(i) || i < 0 || i >= phase.options.length))
    throw new GameError(`Choose exactly ${phase.keepCount} card${phase.keepCount === 1 ? "" : "s"} to keep`);
  const kept = unique.map((i) => phase.options[i]);
  const returned = phase.options.filter((_, i) => !unique.includes(i));
  let k = 0;
  for (const c of me.cards) if (!c.revealed) c.role = kept[k++];
  returnToCourt(g, returned);
  log(g, `${me.name} exchanges cards with the Court.`);
  noteHandChanged(g, me.id);
  endTurn(g);
}

// ---------- responses ----------

function pass(g: Game, me: Player): void {
  const phase = g.phase;
  if (phase.type === "respondAction") {
    if (!phase.awaiting.includes(me.id)) throw new GameError("You've already responded");
    phase.awaiting = phase.awaiting.filter((id) => id !== me.id);
    const info = ACTIONS[phase.act.type];
    if (me.id === phase.act.targetId) phase.act.targetDeclinedBlock = true;
    // Letting it happen says something about what you hold.
    const scope = blockScope(g, phase.act.type);
    if (scope === "anyone" || (scope === "target" && me.id === phase.act.targetId))
      noteDeclinedBlock(g, me.id, blockersOf(g, phase.act.type), DECLINE_TELL[phase.act.type] ?? 0.6);
    if (phase.awaiting.length === 0) {
      if (phase.challengeAllowed && info.claim) noteStood(g, phase.act.actorId, info.claim, info.pair);
      resolveAction(g, phase.act);
    }
    return;
  }
  if (phase.type === "respondBlock") {
    if (!phase.awaiting.includes(me.id)) throw new GameError("You've already responded");
    phase.awaiting = phase.awaiting.filter((id) => id !== me.id);
    if (phase.awaiting.length === 0) {
      const blocker = getPlayer(g, phase.block.blockerId);
      if (phase.block.pair) noteStood(g, blocker.id, phase.block.role, true);
      else noteStoodAny(g, blocker.id, phase.block.anyOf ?? [phase.block.role]);
      log(g, `${blocker.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
      refundBlocked(g, phase.act);
      endTurn(g);
    }
    return;
  }
  throw new GameError("Nothing to respond to");
}

/** How loudly passing up a block says "I don't hold the blocker" (see lib/dossier.ts). */
// Twins: passing up Bulwark only says "not two Wardens", a faint hint about holding one.
const DECLINE_TELL: Partial<Record<ActionType, number>> = { assassinate: 2.5, steal: 0.9, foreignAid: 0.12, plunder: 0.9, coup: 0.15 };

export function canChallenge(g: Game, p: Player): boolean {
  const phase = g.phase;
  if (phase.type === "respondAction") return phase.challengeAllowed && phase.awaiting.includes(p.id);
  if (phase.type === "respondBlock") return phase.awaiting.includes(p.id);
  return false;
}

export function blockOptions(g: Game, p: Player): Role[] {
  const phase = g.phase;
  if (phase.type !== "respondAction" || !phase.awaiting.includes(p.id)) return [];
  const scope = blockScope(g, phase.act.type);
  if (scope === "anyone") return blockersOf(g, phase.act.type);
  if (scope === "target" && phase.act.targetId === p.id && canClaimBlock(g, phase.act.type, p)) return blockersOf(g, phase.act.type);
  return [];
}

function challenge(g: Game, me: Player): void {
  const phase = g.phase;
  if (!canChallenge(g, me)) throw new GameError("You can't challenge right now");
  noteChallenge(g, me.id);
  if (phase.type === "respondAction") {
    const act = phase.act;
    const actor = getPlayer(g, act.actorId);
    const claimedRole = ACTIONS[act.type].claim!;
    const pair = !!ACTIONS[act.type].pair;
    if (act.targetId && act.targetId !== me.id && !phase.awaiting.includes(act.targetId)) {
      act.targetDeclinedBlock = true;
    }
    log(g, `${me.name} challenges ${actor.name}'s ${pair ? pairName(claimedRole) : roleName(claimedRole)}.`);
    return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole, ...(pair ? { pair } : {}) });
  }
  if (phase.type === "respondBlock") {
    const blocker = getPlayer(g, phase.block.blockerId);
    const anyOf = phase.block.anyOf ?? [phase.block.role];
    const pair = !!phase.block.pair;
    log(g, `${me.name} challenges ${blocker.name}'s ${pair ? pairName(anyOf) : claimName(anyOf)}.`);
    return startChallenge(g, {
      act: phase.act,
      block: phase.block,
      challengerId: me.id,
      defenderId: blocker.id,
      claimedRole: phase.block.role,
      ...(anyOf.length > 1 ? { anyOf } : {}),
      ...(pair ? { pair } : {}),
    });
  }
}

/**
 * A block claims every character that could block the action at once ("Corsair or Envoy"): the
 * blocker never names one, and showing any of them proves it. `role` only picks which is shown.
 */
function block(g: Game, me: Player, role?: Role): void {
  const phase = g.phase;
  if (phase.type !== "respondAction") throw new GameError("Nothing to block");
  const anyOf = blockOptions(g, me);
  if (!anyOf.length || (role && !anyOf.includes(role))) throw new GameError("You can't block that way");
  const actor = getPlayer(g, phase.act.actorId);
  // Twins: a pair block (Bulwark) claims two of one of its characters.
  const pairBlock = pairBlockOf(g, phase.act.type);
  const claimed = pairBlock ? `${pairName(anyOf)} (${pairBlock})` : claimName(anyOf);
  log(g, `${me.name} blocks ${actor.name}'s ${ACTIONS[phase.act.type].label} claiming ${claimed}.`);
  // Nobody challenged the action's own claim before the block came in.
  const claim = ACTIONS[phase.act.type].claim;
  if (phase.challengeAllowed && claim) noteStood(g, actor.id, claim, ACTIONS[phase.act.type].pair);
  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  noteFaced(g, others);
  g.phase = {
    type: "respondBlock",
    act: phase.act,
    block: { blockerId: me.id, role: role ?? anyOf[0], ...(anyOf.length > 1 ? { anyOf } : {}), ...(pairBlock ? { pair: true } : {}) },
    awaiting: others,
  };
}

// ---------- challenges & influence ----------

function startChallenge(
  g: Game,
  c: { act: Act; block?: Block; challengerId: string; defenderId: string; claimedRole: Role; anyOf?: Role[]; pair?: boolean },
) {
  g.phase = { type: "challengeDefense", ...c };
  const defender = getPlayer(g, c.defenderId);
  // With a single card that can't prove the claim there's no decision to make (nor a pair).
  const live = defender.cards.map((card, i) => ({ card, i })).filter((x) => !x.card.revealed);
  if (live.length === 1 && (c.pair || !provenBy(c).includes(live[0].card.role))) {
    reveal(g, defender, live[0].i);
  }
}

function reveal(g: Game, me: Player, cardIndex: number): void {
  const phase = g.phase;
  const card = me.cards[cardIndex];
  if (!card || card.revealed) throw new GameError("Choose one of your face-down cards");

  if (phase.type === "loseInfluence") {
    if (phase.playerId !== me.id) throw new GameError("It's not you who loses influence");
    revealCard(g, me, cardIndex, phase.spoilsTo);
    if (checkGameOver(g)) return;
    return runNext(g, phase.next);
  }

  if (phase.type === "challengeDefense") {
    if (phase.defenderId !== me.id) throw new GameError("You aren't being challenged");
    const challenger = getPlayer(g, phase.challengerId);

    // What proves the claim: the card picked, or for a pair (Twins) both face-down copies.
    const pair = !!phase.pair;
    const proof = pair ? pairProof(me.cards, provenBy(phase)) : provenBy(phase).includes(card.role) ? [card] : [];

    if (proof.length) {
      // Proven: shuffle the card(s) back into the Court and draw replacements.
      const shown = proof[0].role;
      log(g, `${me.name} reveals ${pair ? pairName(shown) : roleName(shown)} and wins the challenge.`);
      noteProven(g, me.id, shown);
      g.flash = { id: g.logSeq, playerId: me.id, role: shown, ...(pair ? { count: 2 } : {}) };
      returnToCourt(g, proof.map((c) => c.role));
      const fresh = drawFromCourt(g, proof.length);
      proof.forEach((c, i) => (c.role = fresh[i]));
      let next: Next;
      if (phase.block) {
        log(g, `${me.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
        refundBlocked(g, phase.act);
        next = { kind: "endTurn" };
      } else {
        next = { kind: "continueAction", act: phase.act };
      }
      // A target who calls the claim and loses their last card is exiled by the action all the same.
      const spoilsTo = phase.block ? undefined : spoilsFor(g, phase.act, challenger.id);
      return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.`, next, spoilsTo);
    }

    // Failed (or declined) to prove: the revealed card is the lost influence.
    log(g, `${me.name} cannot prove ${pair ? pairName(provenBy(phase)) : `the ${claimName(provenBy(phase))}`} and loses the challenge.`);
    noteCaught(g, me.id, provenBy(phase), pair);
    if (bountyFor(g)) return exposed(g, phase, challenger, me, cardIndex);
    // A target caught bluffing a block, on their last card, is exiled by the action all the same.
    revealCard(g, me, cardIndex, phase.block ? spoilsFor(g, phase.act, me.id) : undefined);
    if (phase.block) {
      if (checkGameOver(g)) return;
      log(g, `The block fails.`);
      return resolveAction(g, phase.act);
    }
    // Action fails; any cost paid is refunded.
    const cost = ACTIONS[phase.act.type].cost;
    if (cost && isAlive(me)) me.coins += cost;
    if (checkGameOver(g)) return;
    log(g, `${ACTIONS[phase.act.type].label} fails${cost ? ` and the ${cost} coins are returned` : ""}.`);
    return endTurn(g);
  }

  throw new GameError("You don't need to reveal a card now");
}

/**
 * Bounty variant: `liar` could not prove the claim `challenger` called. An action fails and any
 * cost paid comes back first; then the bounty is paid out of that purse, before losing the card
 * can exile the liar and send their coins to the Treasury. A failed block lets the action through.
 */
function exposed(g: Game, phase: Extract<Phase, { type: "challengeDefense" }>, challenger: Player, liar: Player, cardIndex: number): void {
  if (!phase.block) {
    const cost = ACTIONS[phase.act.type].cost;
    liar.coins += cost;
    log(g, `${ACTIONS[phase.act.type].label} fails${cost ? ` and the ${cost} coins are returned` : ""}.`);
  }
  const { fromLiar, fromTreasury } = bountySplit(bountyFor(g), liar.coins);
  liar.coins -= fromLiar;
  challenger.coins += fromLiar + fromTreasury;
  log(g, bountyText(challenger.name, liar.name, fromLiar, fromTreasury));
  revealCard(g, liar, cardIndex);
  if (checkGameOver(g)) return;
  if (phase.block) {
    log(g, `The block fails.`);
    return resolveAction(g, phase.act);
  }
  return endTurn(g);
}

function loseInfluence(g: Game, p: Player, reason: string, next: Next, spoilsTo?: string): void {
  if (!isAlive(p)) return runNext(g, next);
  const live = p.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  if (live.length === 1) {
    revealCard(g, p, live[0].i, spoilsTo);
    if (checkGameOver(g)) return;
    return runNext(g, next);
  }
  g.phase = { type: "loseInfluence", playerId: p.id, reason, next, ...(spoilsTo ? { spoilsTo } : {}) };
}

/**
 * Reveals one of `p`'s cards. If that exiles them, their coins go to `spoilsTo` when given
 * (Sharper Shade with Spoils), otherwise back to the Treasury.
 */
function revealCard(g: Game, p: Player, i: number, spoilsTo?: string) {
  p.cards[i].revealed = true;
  noteLost(g, p.id, p.cards[i].role);
  log(g, `${p.name} loses influence: ${roleName(p.cards[i].role)} is revealed.`);
  if (!isAlive(p)) {
    log(g, `${p.name} has been exiled.`);
    const taker = spoilsTo ? g.players.find((x) => x.id === spoilsTo) : undefined;
    if (taker && isAlive(taker) && p.coins > 0) {
      taker.coins += p.coins;
      log(g, `${taker.name} takes ${p.coins} coin${p.coins === 1 ? "" : "s"} from ${p.name}'s purse.`);
    }
    p.coins = 0; // whatever is not taken returns to the Treasury
  }
}

/** A block stopped `act`: hand back its cost if this game refunds it (Sharper Shade). */
function refundBlocked(g: Game, act: Act): void {
  const actor = getPlayer(g, act.actorId);
  const cost = costOf(g, act.type, actor);
  if (!refundIfBlocked(g, act.type) || !cost || !isAlive(actor)) return;
  actor.coins += cost;
  log(g, `${actor.name} gets the ${cost} coins back.`);
}

function checkGameOver(g: Game): boolean {
  const alive = alivePlayers(g);
  if (alive.length <= 1) {
    const winner = alive[0] ?? getPlayer(g, g.currentPlayerId);
    g.phase = { type: "ended", winnerId: winner.id };
    g.lastWinnerId = winner.id;
    log(g, `${winner.name} wins!`);
    return true;
  }
  return false;
}

function runNext(g: Game, next: Next): void {
  switch (next.kind) {
    case "endTurn":
      return endTurn(g);
    case "continueAction":
      return continueAction(g, next.act);
    case "resolveAction":
      return resolveAction(g, next.act);
  }
}

function endTurn(g: Game): void {
  if (checkGameOver(g)) return;
  const idx = g.players.findIndex((p) => p.id === g.currentPlayerId);
  for (let step = 1; step <= g.players.length; step++) {
    const p = g.players[(idx + step) % g.players.length];
    if (isAlive(p)) {
      g.currentPlayerId = p.id;
      break;
    }
  }
  g.phase = { type: "action" };
}

// ---------- walking out ----------

/**
 * A player leaves a game in progress. If nobody but bots would be left, the game simply ends.
 * Otherwise they are exiled on the spot (both cards face up, coins to the Treasury), everyone is
 * told, and whatever the table was waiting on carries on without them.
 */
function leaveGame(g: Game, me: Player): void {
  if (me.left) return;
  me.left = true;
  const phase = g.phase;
  log(g, `${me.name} left the game.`);
  g.notice = { id: g.logSeq, text: `${me.name} left the game.` };

  if (g.hostId === me.id) {
    const next = g.players.find((p) => !p.isBot && !p.left);
    if (next) {
      g.hostId = next.id;
      log(g, `${next.name} is now the host.`);
    }
  }

  if (phase.type === "ended") return;

  if (!g.players.some((p) => !p.isBot && !p.left)) {
    // Nobody left to play for: the bots don't finish the game among themselves.
    const winner = alivePlayers(g).find((p) => p.id !== me.id) ?? g.players.find((p) => p.id !== me.id) ?? me;
    for (const c of me.cards) c.revealed = true;
    me.coins = 0;
    g.phase = { type: "ended", winnerId: winner.id };
    log(g, "The game is abandoned.");
    return;
  }

  if (isAlive(me)) {
    for (const c of me.cards) {
      if (c.revealed) continue;
      c.revealed = true;
      noteLost(g, me.id, c.role);
    }
    me.coins = 0;
    log(g, `${me.name} has been exiled.`);
  }
  if (checkGameOver(g)) return;

  const gone = (id?: string | null) => id === me.id;
  switch (phase.type) {
    case "action":
      if (gone(g.currentPlayerId)) return endTurn(g);
      return;

    case "respondAction":
      if (gone(phase.act.actorId)) return endTurn(g);
      if (!phase.awaiting.includes(me.id)) return;
      phase.awaiting = phase.awaiting.filter((id) => id !== me.id);
      if (gone(phase.act.targetId)) phase.act.targetDeclinedBlock = true;
      if (phase.awaiting.length === 0) return resolveAction(g, phase.act);
      return;

    case "respondBlock":
      if (gone(phase.act.actorId)) return endTurn(g);
      if (gone(phase.block.blockerId)) {
        log(g, "The block fails.");
        return resolveAction(g, phase.act);
      }
      if (!phase.awaiting.includes(me.id)) return;
      phase.awaiting = phase.awaiting.filter((id) => id !== me.id);
      if (phase.awaiting.length === 0) {
        log(g, `${getPlayer(g, phase.block.blockerId).name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
        refundBlocked(g, phase.act);
        return endTurn(g);
      }
      return;

    case "challengeDefense":
      if (gone(phase.defenderId)) {
        // Walking out is no proof: the claim falls.
        if (!phase.block) return endTurn(g);
        log(g, "The block fails.");
        return resolveAction(g, phase.act);
      }
      if (gone(phase.challengerId)) {
        if (phase.block) {
          log(g, `${getPlayer(g, phase.defenderId).name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
          refundBlocked(g, phase.act);
          return endTurn(g);
        }
        return continueAction(g, phase.act);
      }
      return;

    case "loseInfluence":
      if (gone(phase.playerId)) return runNext(g, phase.next);
      return;

    case "exchange":
      if (gone(phase.act.actorId)) {
        returnToCourt(g, phase.options.slice(phase.keepCount));
        return endTurn(g);
      }
      return;
  }
}
