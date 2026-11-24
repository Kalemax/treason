// Pure game engine. Runs only on the server; clients see a filtered view (lib/view.ts).
import {
  ACTIONS,
  ALL_ROLES,
  COPIES_PER_ROLE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MUST_COUP_AT,
  ROLES,
  STARTING_COINS,
  EXCHANGE_DRAW,
  STEAL_AMOUNT,
  TAKE_AMOUNT,
  claimName,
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
  type Dossier,
} from "./dossier";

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
}

/** A card shown publicly to prove a claim, before it is shuffled back into the Court. */
export interface Flash {
  id: number;
  playerId: string;
  role: Role;
  /** How many were shown: 2 when a pair claim was proven. Absent means 1. */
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
  role: Role;
  /** The blocker claims two of `role` (Bulwark), not one. */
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
      /** Two of `claimedRole` were claimed: only showing both proves it. */
      pair?: boolean;
    }
  | { type: "loseInfluence"; playerId: string; reason: string; next: Next }
  | { type: "exchange"; act: Act; options: Role[]; keepCount: number }
  | { type: "ended"; winnerId: string };

export interface LogEntry {
  id: number;
  text: string;
}

export interface Game {
  code: string;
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
}

export type Move =
  | { type: "start" }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  | { type: "addBot" }
  | { type: "rematch" }
  | { type: "action"; action: ActionType; targetId?: string }
  | { type: "pass" }
  | { type: "challenge" }
  | { type: "block"; role: Role }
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

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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

function log(g: Game, text: string) {
  g.logSeq += 1;
  g.log.push({ id: g.logSeq, text });
  if (g.log.length > LOG_LIMIT) g.log.splice(0, g.log.length - LOG_LIMIT);
}

// ---------- lifecycle ----------

export function createGame(code: string, hostName: string): { game: Game; player: Player } {
  const player = newPlayer(hostName);
  const game: Game = {
    code,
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
  for (const r of ALL_ROLES) for (let i = 0; i < COPIES_PER_ROLE; i++) deck.push(r);
  shuffle(deck);
  for (const p of g.players) {
    p.coins = STARTING_COINS;
    p.cards = [
      { role: deck.pop()!, revealed: false },
      { role: deck.pop()!, revealed: false },
    ];
  }
  g.deck = deck;
  g.dossiers = {};
  // The winner of the last game starts; otherwise pick at random.
  const starter =
    g.players.find((p) => p.id === g.lastWinnerId) ?? g.players[Math.floor(Math.random() * g.players.length)];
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
      if (phase.type !== "lobby") throw new GameError("You can only leave from the lobby");
      removeFromLobby(g, playerId, "left");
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
  // A pair claim needs two face-down cards.
  const pairs = influence(p) >= 2;
  return (Object.keys(ACTIONS) as ActionType[]).filter((a) => p.coins >= ACTIONS[a].cost && (pairs || !ACTIONS[a].pair));
}

function declareAction(g: Game, me: Player, type: ActionType, targetId?: string): void {
  if (g.phase.type !== "action") throw new GameError("Not the time to take an action");
  if (g.currentPlayerId !== me.id) throw new GameError("It's not your turn");
  const info = ACTIONS[type];
  if (!info) throw new GameError("Unknown action");
  if (!availableActions(g, me).includes(type)) {
    if (me.coins >= MUST_COUP_AT) throw new GameError(`With ${MUST_COUP_AT}+ coins you must Coup`);
    throw new GameError("You can't afford that");
  }

  const act: Act = { type, actorId: me.id };
  let target: Player | undefined;
  if (info.needsTarget) {
    target = g.players.find((p) => p.id === targetId);
    if (!target || target.id === me.id || !isAlive(target)) throw new GameError("Choose a valid target");
    act.targetId = target.id;
  }

  me.coins -= info.cost;

  const t = target?.name;
  const desc: Record<ActionType, string> = {
    income: `${me.name} takes Income (+1).`,
    foreignAid: `${me.name} attempts Foreign Aid.`,
    coup: `${me.name} pays 7 and launches a Coup against ${t}.`,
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

  if (!info.claim) {
    // Income cannot be challenged or blocked. Nobody can challenge a Coup; only its target
    // may block it, and only if they could claim a pair (see continueAction).
    if (info.blockers === "none") return resolveAction(g, act);
    if (info.blockers === "target") return continueAction(g, act);
  }

  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  if (info.claim) noteFaced(g, others);
  g.phase = { type: "respondAction", act, awaiting: others, challengeAllowed: !!info.claim };
}

/** Whether `p` could block an action of this kind at all: a pair block needs two cards. */
function couldBlock(type: ActionType, p: Player): boolean {
  return isAlive(p) && (!ACTIONS[type].pairBlock || influence(p) >= 2);
}

/** Called after an action's claim has survived (or skipped) the challenge stage. */
function continueAction(g: Game, act: Act): void {
  const info = ACTIONS[act.type];
  if (info.blockers === "target" && act.targetId && !act.targetDeclinedBlock) {
    const target = getPlayer(g, act.targetId);
    if (couldBlock(act.type, target)) {
      g.phase = { type: "respondAction", act, awaiting: [target.id], challengeAllowed: false };
      return;
    }
  }
  resolveAction(g, act);
}

function resolveAction(g: Game, act: Act): void {
  const actor = getPlayer(g, act.actorId);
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
    case "windfall": {
      const amount = TAKE_AMOUNT[act.type]!;
      actor.coins += amount;
      log(g, `${actor.name} collects ${act.type === "tax" ? "Tax" : "a Windfall"} (+${amount}).`);
      return endTurn(g);
    }
    case "steal":
    case "plunder": {
      const amount = target && isAlive(target) ? Math.min(STEAL_AMOUNT[act.type]!, target.coins) : 0;
      if (target) target.coins -= amount;
      actor.coins += amount;
      const verb = act.type === "steal" ? "steals" : "plunders";
      log(g, `${actor.name} ${verb} ${amount} coin${amount === 1 ? "" : "s"}${target ? ` from ${target.name}` : ""}.`);
      return endTurn(g);
    }
    case "assassinate":
    case "ambush":
    case "coup":
      if (target && isAlive(target)) {
        const reason =
          act.type === "coup"
            ? `${actor.name} launched a Coup against you.`
            : act.type === "ambush"
              ? `${actor.name} ambushed you.`
              : `${actor.name} assassinated you.`;
        return loseInfluence(g, target, reason, { kind: "endTurn" });
      }
      return endTurn(g);
    case "exchange":
    case "grandExchange": {
      const drawn = g.deck.splice(0, Math.min(EXCHANGE_DRAW[act.type]!, g.deck.length));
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
  g.deck.push(...returned);
  shuffle(g.deck);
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
    if (info.blockers === "anyone" || (info.blockers === "target" && me.id === phase.act.targetId))
      noteDeclinedBlock(g, me.id, info.blockedBy, DECLINE_TELL[phase.act.type] ?? 0.6);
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
      noteStood(g, blocker.id, phase.block.role, phase.block.pair);
      log(g, `${blocker.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
      endTurn(g);
    }
    return;
  }
  throw new GameError("Nothing to respond to");
}

/** How loudly passing up a block says "I don't hold the blocker" (see lib/dossier.ts). */
// Passing up Bulwark only says "not two Wardens", which is a faint hint about holding one.
const DECLINE_TELL: Partial<Record<ActionType, number>> = { assassinate: 2.5, steal: 0.9, plunder: 0.9, foreignAid: 0.12, coup: 0.15 };

export function canChallenge(g: Game, p: Player): boolean {
  const phase = g.phase;
  if (phase.type === "respondAction") return phase.challengeAllowed && phase.awaiting.includes(p.id);
  if (phase.type === "respondBlock") return phase.awaiting.includes(p.id);
  return false;
}

export function blockOptions(g: Game, p: Player): Role[] {
  const phase = g.phase;
  if (phase.type !== "respondAction" || !phase.awaiting.includes(p.id)) return [];
  const info = ACTIONS[phase.act.type];
  if (info.blockers === "anyone") return info.blockedBy;
  if (info.blockers === "target" && phase.act.targetId === p.id && couldBlock(phase.act.type, p)) return info.blockedBy;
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
    log(g, `${me.name} challenges ${actor.name}'s ${claimName(claimedRole, pair)}.`);
    return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole, ...(pair ? { pair } : {}) });
  }
  if (phase.type === "respondBlock") {
    const blocker = getPlayer(g, phase.block.blockerId);
    const pair = !!phase.block.pair;
    log(g, `${me.name} challenges ${blocker.name}'s ${claimName(phase.block.role, pair)}.`);
    return startChallenge(g, {
      act: phase.act,
      block: phase.block,
      challengerId: me.id,
      defenderId: blocker.id,
      claimedRole: phase.block.role,
      ...(pair ? { pair } : {}),
    });
  }
}

function block(g: Game, me: Player, role: Role): void {
  const phase = g.phase;
  if (phase.type !== "respondAction") throw new GameError("Nothing to block");
  if (!blockOptions(g, me).includes(role)) throw new GameError("You can't block that way");
  const actor = getPlayer(g, phase.act.actorId);
  const info = ACTIONS[phase.act.type];
  const pair = !!info.pairBlock;
  log(
    g,
    pair
      ? `${me.name} blocks ${actor.name}'s ${info.label} claiming ${claimName(role, true)} (${info.pairBlock}).`
      : `${me.name} blocks ${actor.name}'s ${info.label} claiming ${roleName(role)}.`,
  );
  // Nobody challenged the action's own claim before the block came in.
  if (phase.challengeAllowed && info.claim) noteStood(g, actor.id, info.claim, info.pair);
  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  noteFaced(g, others);
  g.phase = { type: "respondBlock", act: phase.act, block: { blockerId: me.id, role, ...(pair ? { pair } : {}) }, awaiting: others };
}

// ---------- challenges & influence ----------

function startChallenge(
  g: Game,
  c: { act: Act; block?: Block; challengerId: string; defenderId: string; claimedRole: Role; pair?: boolean },
) {
  g.phase = { type: "challengeDefense", ...c };
  const defender = getPlayer(g, c.defenderId);
  // With a single card that can't prove the claim there's no decision to make.
  const live = defender.cards.map((card, i) => ({ card, i })).filter((x) => !x.card.revealed);
  if (live.length === 1 && (c.pair || live[0].card.role !== c.claimedRole)) {
    reveal(g, defender, live[0].i);
  }
}

function reveal(g: Game, me: Player, cardIndex: number): void {
  const phase = g.phase;
  const card = me.cards[cardIndex];
  if (!card || card.revealed) throw new GameError("Choose one of your face-down cards");

  if (phase.type === "loseInfluence") {
    if (phase.playerId !== me.id) throw new GameError("It's not you who loses influence");
    revealCard(g, me, cardIndex);
    if (checkGameOver(g)) return;
    return runNext(g, phase.next);
  }

  if (phase.type === "challengeDefense") {
    if (phase.defenderId !== me.id) throw new GameError("You aren't being challenged");
    const challenger = getPlayer(g, phase.challengerId);
    const pair = !!phase.pair;
    // What proves the claim: the card picked, or for a pair both face-down copies.
    const copies = me.cards.filter((c) => !c.revealed && c.role === phase.claimedRole);
    const proof = pair ? (copies.length >= 2 ? copies.slice(0, 2) : []) : card.role === phase.claimedRole ? [card] : [];

    if (proof.length) {
      // Proven: shuffle the card(s) back into the Court and draw replacements.
      log(g, `${me.name} reveals ${claimName(phase.claimedRole, pair)} and wins the challenge.`);
      noteProven(g, me.id, phase.claimedRole);
      g.flash = { id: g.logSeq, playerId: me.id, role: phase.claimedRole, ...(pair ? { count: 2 } : {}) };
      g.deck.push(...proof.map((c) => c.role));
      shuffle(g.deck);
      for (const c of proof) c.role = g.deck.pop()!;
      let next: Next;
      if (phase.block) {
        log(g, `${me.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
        next = { kind: "endTurn" };
      } else {
        next = { kind: "continueAction", act: phase.act };
      }
      return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.`, next);
    }

    // Failed (or declined) to prove: the revealed card is the lost influence.
    log(g, `${me.name} cannot prove ${pair ? claimName(phase.claimedRole, true) : `the ${roleName(phase.claimedRole)}`} and loses the challenge.`);
    noteCaught(g, me.id, phase.claimedRole, pair);
    revealCard(g, me, cardIndex);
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

function loseInfluence(g: Game, p: Player, reason: string, next: Next): void {
  if (!isAlive(p)) return runNext(g, next);
  const live = p.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  if (live.length === 1) {
    revealCard(g, p, live[0].i);
    if (checkGameOver(g)) return;
    return runNext(g, next);
  }
  g.phase = { type: "loseInfluence", playerId: p.id, reason, next };
}

function revealCard(g: Game, p: Player, i: number) {
  p.cards[i].revealed = true;
  noteLost(g, p.id, p.cards[i].role);
  log(g, `${p.name} loses influence: ${roleName(p.cards[i].role)} is revealed.`);
  if (!isAlive(p)) {
    p.coins = 0; // coins return to the Treasury
    log(g, `${p.name} has been exiled.`);
  }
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
