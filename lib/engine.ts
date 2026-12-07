// Pure game engine. Runs only on the server; clients see a filtered view (lib/view.ts).
import {
  ACTIONS,
  COPIES_PER_ROLE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MUST_COUP_AT,
  ROLES,
  STARTING_COINS,
  claimOf,
  type ActionType,
  type Role,
} from "./roles";
import {
  dossierOf,
  noteCardChanged,
  noteCleared,
  noteConversion,
  noteDenied,
  noteHolds,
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
import {
  ANTIDOTE_PRICE,
  collectAmount,
  isRivalCourt,
  isValidCourt,
  randomCourt,
  RANSOM_PRICE,
  seatOrder,
  waylayAmount,
} from "./variants/rivalCourt";
import {
  CONSULT_DRAW,
  HOUSES,
  QUESTION_PAY,
  canTarget,
  confessorReworked,
  forget,
  freeForAll,
  houseOf,
  isHostile,
  legalTargets,
  otherHouse,
  remember,
  rosesAndThorns,
  type House,
  type Note,
} from "./variants/roseThorn";

// Rose & Thorn's house rule and private notes, for the view, the bots and the tests.
export { canTarget, freeForAll, houseOf, legalTargets, notesOn, type Note } from "./variants/roseThorn";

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
  /** Rose & Thorn: public allegiance, dealt at the start of each game. */
  house?: House;
}

/** A card shown publicly to prove a claim, before it is shuffled back into the Court. */
export interface Flash {
  id: number;
  playerId: string;
  role: Role;
  /** How many were shown: 2 when a pair claim (Twins) was proven. Absent means 1. */
  count?: number;
  /**
   * Rose & Thorn: "clean" is a Pilfer challenged and won, so the whole face-down hand (`roles`)
   * is shown to prove there is no Magnate in it. Missing: one card proving a claim (`role`).
   */
  kind?: "proof" | "clean";
  roles?: Role[];
}

export interface Act {
  type: ActionType;
  actorId: string;
  targetId?: string;
  /** Denounce (reworked Confessor): the character named. */
  role?: Role;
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
  /** The Rival Court: poison has been dealt with, so the current player now takes their turn. */
  | { kind: "beginTurn" }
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
      /** Rose & Thorn: the claim was "I hold no claimedRole" (Pilfer): the defender is wrong if they hold one. */
      inverted?: boolean;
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
  /** The Rival Court: a poisoned player, at the start of their turn, pays for the antidote or loses a card. */
  | { type: "antidote"; playerId: string }
  /** The Rival Court: a Masquerade went through and the actor picks which card to give. */
  | { type: "masquerade"; act: Act }
  /** Rose & Thorn: a Question landed, and the target picks which face-down card to show the Confessor. */
  | { type: "showCard"; act: Act }
  /**
   * Rose & Thorn: the Confessor looks at the card (only they see `role`; everyone sees which card
   * it is) and leaves it or has it swapped. Reworked, the game picks the card at random.
   */
  | { type: "examine"; act: Act; cardIndex: number; role: Role }
  | { type: "ended"; winnerId: string };

export interface LogEntry {
  id: number;
  text: string;
}

/** The Rival Court: one card a player privately knows another player holds (after a Masquerade). */
export interface MaskNote {
  viewer: string;
  subject: string;
  cardIndex: number;
  role: Role;
}

/** The Rival Court: what a player gave and got in their latest Masquerade. Private to that player. */
export interface Swap {
  /** Log sequence number when it happened. */
  id: number;
  /** The other player; missing when the trade was with the Court. */
  withId?: string;
  gave: Role;
  got: Role;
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
  /** The Rival Court: the five characters in play, one per seat, chosen by the host. Public. */
  court?: Role[];
  /** The Rival Court: poisoned players and who poisoned them (target id -> poisoner id). Public. */
  poison?: Record<string, string>;
  /** The Rival Court: private knowledge from Masquerades. Never sent, except each viewer's own (lib/view.ts). */
  maskNotes?: MaskNote[];
  /** The Rival Court: each player's latest Masquerade, as they saw it. Private to that player. */
  swaps?: Record<string, Swap>;
  /** Rose & Thorn: coins in the Alms box, fed by Defect and Sway, emptied by Pilfer. Public. */
  alms?: number;
  /**
   * Rose & Thorn: what each player has privately seen of another's hand: notes[viewer][subject].
   * Never sent to anyone else (see lib/variants/roseThorn.ts).
   */
  notes?: Record<string, Record<string, Note[]>>;
  /** Rose & Thorn: whether the table was last announced as a free-for-all (everyone living in one house). */
  freeForAll?: boolean;
}

export type Move =
  | { type: "start" }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  | { type: "setVariant"; variant: VariantId }
  | { type: "addBot" }
  | { type: "rematch" }
  /** `role`: the character named by a Denounce (required for it, ignored otherwise). */
  | { type: "action"; action: ActionType; targetId?: string; role?: Role }
  | { type: "pass" }
  | { type: "challenge" }
  | { type: "block"; role?: Role }
  | { type: "reveal"; cardIndex: number }
  | { type: "exchange"; keep: number[] }
  // The Rival Court
  | { type: "court"; court: Role[] }
  | { type: "antidote"; pay: boolean }
  | { type: "give"; cardIndex: number }
  /** Rose & Thorn, questioned: the card you show the Confessor. */
  | { type: "show"; cardIndex: number }
  /** Rose & Thorn, questioning: leave the card you saw, or make them swap it with the Court. */
  | { type: "examine"; swap: boolean };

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
  // The Rival Court: a new lobby starts on a random mix so players meet the rivals; the host can change it.
  if (isRivalCourt(game)) game.court = randomCourt();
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
  if (isRivalCourt(g)) startRivalCourt(g);
  // The winner of the last game starts; otherwise pick at random.
  const starter =
    g.players.find((p) => p.id === g.lastWinnerId) ?? g.players[randomInt(g.players.length)];
  g.currentPlayerId = starter.id;
  if (g.players.length === 2) starter.coins = 1;
  g.phase = { type: "action" };
  log(g, `The game begins. ${starter.name} goes first.`);
  if (rosesAndThorns(g)) startHouses(g, starter);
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
      if (isRivalCourt(g) && !isValidCourt(g.court)) g.court = randomCourt();
      return;

    case "court":
      if (phase.type !== "lobby") throw new GameError("The Court is chosen in the lobby");
      if (playerId !== g.hostId) throw new GameError("Only the host can choose the Court");
      if (!isRivalCourt(g)) throw new GameError("This game plays the classic characters");
      if (!isValidCourt(move.court)) throw new GameError("Choose one character for each seat");
      g.court = seatOrder(move.court);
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
      delete g.poison;
      delete g.maskNotes;
      delete g.swaps;
      if (rosesAndThorns(g)) (g.alms = 0), (g.notes = {});
      // Anyone who walked out of the game does not come back for the rematch.
      for (const p of g.players.filter((x) => x.left && !x.isBot)) removeFromLobby(g, p.id, "is gone");
      g.lobbySince = Date.now();
      g.phase = { type: "lobby" };
      log(g, "Back to the lobby for a rematch.");
      return;

    case "action":
      return declareAction(g, me, move.action, move.targetId, move.role);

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

    case "antidote":
      return antidote(g, me, move.pay);

    case "give":
      return give(g, me, move.cardIndex);

    case "show":
      return showCard(g, me, move.cardIndex);

    case "examine":
      return examine(g, me, move.swap);
  }
  throw new GameError("Unknown move");
}

// ---------- actions ----------

export function availableActions(g: Game, p: Player): ActionType[] {
  if (g.phase.type !== "action" || g.currentPlayerId !== p.id) return [];
  if (p.coins >= MUST_COUP_AT) return ["coup"];
  // A pair claim (Twins) needs two face-down cards; an aimed action needs someone to aim at.
  return actionsInPlay(g).filter(
    (a) =>
      p.coins >= costOf(g, a, p) &&
      (!ACTIONS[a].pair || influence(p) >= 2) &&
      (!ACTIONS[a].needsTarget || validTargets(g, p, a).length > 0) &&
      (!rosesAndThorns(g) || houseActionOpen(g, p, a)),
  );
}

/** Who `p` may aim `action` at: anyone else still in the game (but nobody already poisoned). */
export function validTargets(g: Game, p: Player, action: ActionType): Player[] {
  return alivePlayers(g).filter((t) => t.id !== p.id && !(action === "poison" && isPoisoned(g, t.id)));
}

function declareAction(g: Game, me: Player, type: ActionType, targetId?: string, named?: Role): void {
  if (g.phase.type !== "action") throw new GameError("Not the time to take an action");
  if (g.currentPlayerId !== me.id) throw new GameError("It's not your turn");
  const info = ACTIONS[type];
  if (!info) throw new GameError("Unknown action");
  if (!availableActions(g, me).includes(type)) {
    if (me.coins >= MUST_COUP_AT) throw new GameError(`With ${MUST_COUP_AT}+ coins you must Coup`);
    if (type === "coup" && hasSealRule(g)) throw new GameError(`A Coup costs you ${costOf(g, type, me)} coins`);
    if (type === "pilfer" && rosesAndThorns(g) && !g.alms) throw new GameError("The Alms box is empty");
    throw new GameError("You can't afford that");
  }

  const act: Act = { type, actorId: me.id };
  let target: Player | undefined;
  if (info.needsTarget) {
    target = g.players.find((p) => p.id === targetId);
    if (!target || target.id === me.id || !isAlive(target)) throw new GameError("Choose a valid target");
    if (type === "poison" && isPoisoned(g, target.id)) throw new GameError("They are already poisoned");
    if (isHostile(type) && !canTarget(g, me, target)) throw new GameError("You can't act against your own house");
    act.targetId = target.id;
  }
  if (type === "denounce") {
    if (!named || !courtRoles(g).includes(named)) throw new GameError("Name a character to denounce");
    act.role = named;
  }

  const cost = costOf(g, type, me);
  me.coins -= cost;
  // Sealed Coups: a Coup at the sealed price breaks one of the actor's seals.
  const sealed = type === "coup" && breakSeal(g, me);
  if (info.toAlms) g.alms = (g.alms ?? 0) + cost;

  const t = target?.name;
  const box = g.alms ?? 0;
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
    collect: `${me.name} claims Usurer to Collect.`,
    poison: `${me.name} claims Poisoner and pays ${cost} to poison ${t}.`,
    waylay: `${me.name} claims Brigand to waylay ${t}.`,
    masquerade: `${me.name} claims Changeling to masquerade with ${t}.`,
    masqueradeCourt: `${me.name} claims Changeling to masquerade with the Court.`,
    defect: `${me.name} pays 1 into the Alms box to defect.`,
    sway: `${me.name} pays 2 into the Alms box to sway ${t}.`,
    pilfer: `${me.name} claims to hold no Magnate and reaches for the Alms box (${box} coin${box === 1 ? "" : "s"}).`,
    consult: `${me.name} claims Confessor to consult the Court.`,
    question: `${me.name} claims Confessor to question ${t}.`,
    denounce: `${me.name} claims Confessor and pays ${cost} to denounce ${t} as a ${named ? roleName(named) : ""}.`,
  };
  log(g, desc[type]);

  // The Rival Court: a Coup waits on a target who could pay a Castellan's Ransom.
  if (type === "coup" && target && canRansom(g, target)) {
    g.phase = { type: "respondAction", act, awaiting: [target.id], challengeAllowed: false };
    return;
  }

  const claim = claimOf(type);
  if (!claim && blockScope(g, type) === "none") {
    // Income and Coup (and Defect and Sway) cannot be challenged or blocked.
    return resolveAction(g, act);
  }
  // Twins: nobody can challenge a Coup, but its target may answer it with Bulwark.
  if (!info.claim && blockScope(g, type) === "target") return continueAction(g, act);

  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  if (claim) noteFaced(g, others);
  g.phase = { type: "respondAction", act, awaiting: others, challengeAllowed: !!claim };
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
    case "defect":
    case "sway":
    case "pilfer":
    case "consult":
    case "question":
    case "denounce":
      return resolveRoseThorn(g, act, actor, target);
    default:
      return resolveRival(g, act, actor, target);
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
  log(g, phase.act.type === "consult" ? `${me.name} consults the Court and returns a card.` : `${me.name} exchanges cards with the Court.`);
  forget(g, me.id);
  noteHandChanged(g, me.id);
  forgetCard(g, me.id);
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
    // The Rival Court: only the target of a Coup may ransom it.
    if (scope === "anyone" || ((scope === "target" || phase.act.type === "coup") && me.id === phase.act.targetId))
      noteDeclinedBlock(g, me.id, blockersOf(g, phase.act.type), phase.act.type === "coup" && isRivalCourt(g) ? RANSOM_DECLINE_TELL : (DECLINE_TELL[phase.act.type] ?? 0.6));
    if (phase.awaiting.length === 0) {
      if (phase.challengeAllowed && info.claim) noteStood(g, phase.act.actorId, info.claim, info.pair);
      // An inverted claim ("I hold no Magnate") that stood hints they lack it.
      if (phase.challengeAllowed && info.denies) noteDenied(g, phase.act.actorId, info.denies);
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
      blockStands(g, phase.act, blocker);
      endTurn(g);
    }
    return;
  }
  throw new GameError("Nothing to respond to");
}

/** How loudly passing up a block says "I don't hold the blocker" (see lib/dossier.ts). */
// Twins: passing up Bulwark only says "not two Wardens", a faint hint about holding one.
const DECLINE_TELL: Partial<Record<ActionType, number>> = {
  assassinate: 2.5,
  steal: 0.9,
  foreignAid: 0.12,
  plunder: 0.9,
  coup: 0.15,
  // The Rival Court.
  poison: 1.5,
  waylay: 0.9,
};
/** The Rival Court: taking a Coup with the coins to ransom it. Hardly anyone holding a Castellan would. */
const RANSOM_DECLINE_TELL = 2.0;

/** A block went unchallenged or was proven. A Castellan's Ransom is paid only now. */
function blockStands(g: Game, act: Act, blocker: Player) {
  if (act.type === "coup" && isRivalCourt(g)) return payRansom(g, blocker);
  log(g, `${blocker.name}'s block stands. ${ACTIONS[act.type].label} fails.`);
  refundBlocked(g, act);
}

export function canChallenge(g: Game, p: Player): boolean {
  const phase = g.phase;
  if (phase.type === "respondAction") return phase.challengeAllowed && phase.awaiting.includes(p.id);
  if (phase.type === "respondBlock") return phase.awaiting.includes(p.id);
  return false;
}

export function blockOptions(g: Game, p: Player): Role[] {
  const phase = g.phase;
  if (phase.type !== "respondAction" || !phase.awaiting.includes(p.id)) return [];
  if (phase.act.type === "coup" && isRivalCourt(g)) return phase.act.targetId === p.id && canRansom(g, p) ? blockersOf(g, "coup") : [];
  const scope = blockScope(g, phase.act.type);
  // Rose & Thorn: blocking is acting against the actor, so not open against your own house.
  if (scope === "anyone" && rosesAndThorns(g) && !canTarget(g, p, getPlayer(g, phase.act.actorId))) return [];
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
    const claim = claimOf(act.type)!;
    const claimedRole = claim.role;
    const pair = !!ACTIONS[act.type].pair;
    if (act.targetId && act.targetId !== me.id && !phase.awaiting.includes(act.targetId)) {
      act.targetDeclinedBlock = true;
    }
    if (claim.inverted) {
      log(g, `${me.name} challenges ${actor.name}'s ${ACTIONS[act.type].label}: ${actor.name} must hold no ${roleName(claimedRole)}.`);
      return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole, inverted: true });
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
  if (!pairBlock && phase.act.type === "coup")
    log(g, `${me.name} claims ${claimName(anyOf)} and offers ${RANSOM_PRICE} coins in ransom against ${actor.name}'s Coup.`);
  else log(g, `${me.name} blocks ${actor.name}'s ${ACTIONS[phase.act.type].label} claiming ${claimed}.`);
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
  c: { act: Act; block?: Block; challengerId: string; defenderId: string; claimedRole: Role; anyOf?: Role[]; pair?: boolean; inverted?: boolean },
) {
  g.phase = { type: "challengeDefense", ...c };
  const defender = getPlayer(g, c.defenderId);
  // With a single card that can't prove the claim there's no decision to make (nor a pair).
  const live = defender.cards.map((card, i) => ({ card, i })).filter((x) => !x.card.revealed);
  if (c.inverted) {
    // "I hold no Magnate": nothing to choose when it is true, and nothing but a card to lose
    // when it is false. Only a liar with two cards has a decision (which one to give up).
    if (!live.some((x) => x.card.role === c.claimedRole)) return clearDenial(g, defender);
    if (live.length === 1) reveal(g, defender, live[0].i);
    return;
  }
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
    const kept = spared(me, phase.next);
    if (kept && card.role === kept && me.cards.some((c) => !c.revealed && c.role !== kept))
      throw new GameError(`Give up a card other than your ${roleName(kept)}: the Denounce still goes ahead`);
    revealCard(g, me, cardIndex, phase.spoilsTo);
    if (checkGameOver(g)) return;
    return runNext(g, phase.next);
  }

  if (phase.type === "challengeDefense") {
    if (phase.defenderId !== me.id) throw new GameError("You aren't being challenged");
    const challenger = getPlayer(g, phase.challengerId);

    if (phase.inverted) return loseDenial(g, me, cardIndex);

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
      proof.forEach((c, i) => {
        c.role = fresh[i];
        forgetCard(g, me.id, me.cards.indexOf(c));
        forget(g, me.id, me.cards.indexOf(c));
      });
      let next: Next;
      if (phase.block) {
        blockStands(g, phase.act, me);
        next = { kind: "endTurn" };
      } else {
        next = { kind: "continueAction", act: phase.act };
      }
      // A target who calls the claim and loses their last card is exiled by the action all the same.
      const spoilsTo = phase.block ? undefined : spoilsFor(g, phase.act, challenger.id);
      // A Denounce whose target called it wrongly still goes ahead (see spared()).
      const goesAhead = !phase.block && phase.act.type === "denounce" && phase.act.targetId === challenger.id;
      return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.${goesAhead ? " The Denounce still goes ahead." : ""}`, next, spoilsTo);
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
  let live = p.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  // Losing a challenge against a Denounce: the card it names is not yours to give up.
  const kept = spared(p, next);
  if (kept && live.some((x) => x.c.role !== kept)) live = live.filter((x) => x.c.role !== kept);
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
  forgetCard(g, p.id, i);
  noteLost(g, p.id, p.cards[i].role);
  forget(g, p.id, i);
  log(g, `${p.name} loses influence: ${roleName(p.cards[i].role)} is revealed.`);
  if (!isAlive(p)) {
    if (g.poison) delete g.poison[p.id]; // poison lapses with its target
    log(g, `${p.name} has been exiled.`);
    const taker = spoilsTo ? g.players.find((x) => x.id === spoilsTo) : undefined;
    if (taker && isAlive(taker) && p.coins > 0) {
      taker.coins += p.coins;
      log(g, `${taker.name} takes ${p.coins} coin${p.coins === 1 ? "" : "s"} from ${p.name}'s purse.`);
    }
    p.coins = 0; // whatever is not taken returns to the Treasury
    announceHouses(g);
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
    case "beginTurn":
      if (isAlive(getPlayer(g, g.currentPlayerId))) {
        g.phase = { type: "action" };
        return;
      }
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
  // The Rival Court: poison is dealt with before anything else, even a forced Coup.
  if (g.currentPlayerId && isPoisoned(g, g.currentPlayerId)) return poisonTakesHold(g);
  g.phase = { type: "action" };
}

// ---------- Rose & Thorn (see lib/variants/roseThorn.ts) ----------

/** Deals the houses, alternating around the table from whoever goes first, and opens the Alms box. */
function startHouses(g: Game, starter: Player): void {
  g.alms = 0;
  g.notes = {};
  const s = g.players.indexOf(starter);
  g.players.forEach((_, i) => {
    g.players[(s + i) % g.players.length].house = i % 2 === 0 ? "rose" : "thorn";
  });
  g.freeForAll = freeForAll(g);
  const sworn = (h: House) =>
    g.players
      .filter((p) => p.house === h)
      .map((p) => p.name)
      .join(", ");
  log(g, `With the Rose: ${sworn("rose")}. With the Thorn: ${sworn("thorn")}.`);
}

/** Pilfer needs coins in the box; a targeted action needs someone the house rule lets you aim at. */
function houseActionOpen(g: Game, p: Player, a: ActionType): boolean {
  if (a === "pilfer" && !g.alms) return false;
  return !ACTIONS[a].needsTarget || legalTargets(g, p, a).length > 0;
}

/** Logs when the table becomes, or stops being, a free-for-all. */
function announceHouses(g: Game): void {
  if (!rosesAndThorns(g)) return;
  const ffa = freeForAll(g);
  if (g.freeForAll === ffa) return;
  g.freeForAll = ffa;
  const alive = alivePlayers(g);
  if (alive.length < 2) return;
  if (ffa) log(g, `Everyone left stands with the ${HOUSES[houseOf(alive[0])].name}. No house protects anyone now.`);
  else log(g, `The houses are divided again. No one may act against their own house.`);
}

function flipHouse(p: Player): void {
  p.house = otherHouse(houseOf(p));
}

function resolveRoseThorn(g: Game, act: Act, actor: Player, target?: Player): void {
  switch (act.type) {
    case "defect":
      flipHouse(actor);
      noteConversion(g, actor.id);
      log(g, `${actor.name} now stands with the ${HOUSES[houseOf(actor)].name}.`);
      announceHouses(g);
      return endTurn(g);
    case "sway":
      if (target && isAlive(target)) {
        flipHouse(target);
        log(g, `${target.name} now stands with the ${HOUSES[houseOf(target)].name}.`);
      }
      noteConversion(g, actor.id);
      announceHouses(g);
      return endTurn(g);
    case "pilfer": {
      const amount = g.alms ?? 0;
      actor.coins += amount;
      g.alms = 0;
      log(g, `${actor.name} empties the Alms box (+${amount}).`);
      return endTurn(g);
    }
    case "consult": {
      const drawn = drawFromCourt(g, CONSULT_DRAW);
      const hand = actor.cards.filter((c) => !c.revealed).map((c) => c.role);
      g.phase = { type: "exchange", act, options: [...hand, ...drawn], keepCount: hand.length };
      return;
    }
    case "question":
      return startQuestion(g, act, actor, target);
    case "denounce": {
      // The target lost their last card challenging: the coins are spent all the same.
      if (!target || !isAlive(target) || !act.role) return endTurn(g);
      const named = roleName(act.role);
      log(g, `${actor.name} denounces ${target.name} as a ${named}.`);
      const hit = target.cards.findIndex((c) => !c.revealed && c.role === act.role);
      if (hit < 0) {
        log(g, `${target.name} is no ${named}. The ${costOf(g, "denounce", actor)} coins are lost.`);
        noteCleared(g, target.id, act.role);
        return endTurn(g);
      }
      revealCard(g, target, hit);
      return endTurn(g);
    }
  }
  endTurn(g);
}

/**
 * A Question went through. The Confessor of "rose-thorn" sees the card the target chooses to show
 * (with one card there is no choice); the reworked one sees a card the game draws at random.
 */
function startQuestion(g: Game, act: Act, actor: Player, target?: Player): void {
  const reworked = confessorReworked(g);
  // Nothing left to look at (the target lost their last card challenging). Reworked, the coin is still paid.
  if (!target || !isAlive(target)) return reworked ? payQuestion(g, actor) : endTurn(g);
  const live = target.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  if (reworked) {
    const cardIndex = live[randomInt(live.length)].i;
    const role = target.cards[cardIndex].role;
    remember(g, actor.id, target.id, { cardIndex, role });
    log(g, `${actor.name} looks at ${target.name}'s ${cardPlace(target, cardIndex)}.`);
    g.phase = { type: "examine", act, cardIndex, role };
    return;
  }
  if (live.length === 1) return startExamine(g, act, target, live[0].i);
  g.phase = { type: "showCard", act };
}

function showCard(g: Game, me: Player, cardIndex: number): void {
  const phase = g.phase;
  if (phase.type !== "showCard" || phase.act.targetId !== me.id) throw new GameError("No one is questioning you");
  const card = me.cards[cardIndex];
  if (!card || card.revealed) throw new GameError("Choose one of your face-down cards");
  startExamine(g, phase.act, me, cardIndex);
}

function startExamine(g: Game, act: Act, target: Player, cardIndex: number): void {
  const actor = getPlayer(g, act.actorId);
  const role = target.cards[cardIndex].role;
  remember(g, actor.id, target.id, { cardIndex, role });
  log(g, `${target.name} shows a card to ${actor.name}.`);
  g.phase = { type: "examine", act, cardIndex, role };
}

function examine(g: Game, me: Player, swap: boolean): void {
  const phase = g.phase;
  if (phase.type !== "examine" || phase.act.actorId !== me.id) throw new GameError("You aren't questioning anyone");
  const target = getPlayer(g, phase.act.targetId);
  const card = target.cards[phase.cardIndex];
  if (swap && card && !card.revealed) {
    returnToCourt(g, [card.role]);
    card.role = drawFromCourt(g, 1)[0];
    forget(g, target.id, phase.cardIndex);
    noteCardChanged(g, target.id, influence(target));
    log(g, `${me.name} makes ${target.name} swap that card with the Court.`);
  } else {
    log(g, `${me.name} hands the card back to ${target.name}.`);
  }
  return finishQuestion(g, me);
}

/** The Question is done: reworked, the Confessor takes its coin; then the turn passes. */
function finishQuestion(g: Game, actor: Player): void {
  if (confessorReworked(g)) return payQuestion(g, actor);
  endTurn(g);
}

function payQuestion(g: Game, actor: Player): void {
  actor.coins += QUESTION_PAY;
  log(g, `${actor.name} takes ${QUESTION_PAY} coin for the Question (+${QUESTION_PAY}).`);
  endTurn(g);
}

/** Which card, as the table sees the hand: "left card", "right card", or "last card". */
function cardPlace(p: Player, cardIndex: number): string {
  if (influence(p) === 1) return "last card";
  return cardIndex === 0 ? "left card" : "right card";
}

/**
 * A challenged Pilfer that was honest: the whole face-down hand is shown to the table, shuffled
 * into the Court and replaced; the challenger loses a card; then the Pilfer goes ahead.
 */
function clearDenial(g: Game, me: Player): void {
  const phase = g.phase;
  if (phase.type !== "challengeDefense") return;
  const live = me.cards.filter((c) => !c.revealed);
  const roles = live.map((c) => c.role);
  log(g, `${me.name} shows ${roles.map(roleName).join(" and ")}: no ${roleName(phase.claimedRole)}. ${me.name} wins the challenge.`);
  g.flash = { id: g.logSeq, playerId: me.id, role: roles[0], roles, kind: "clean" };
  returnToCourt(g, roles);
  const fresh = drawFromCourt(g, live.length);
  live.forEach((c, i) => (c.role = fresh[i]));
  forget(g, me.id);
  noteProven(g, me.id, phase.claimedRole);
  noteHandChanged(g, me.id);
  const challenger = getPlayer(g, phase.challengerId);
  return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.`, { kind: "continueAction", act: phase.act });
}

/** A challenged Pilfer by someone who does hold the Magnate they denied: the card they give up is lost. */
function loseDenial(g: Game, me: Player, cardIndex: number): void {
  const phase = g.phase;
  if (phase.type !== "challengeDefense") return;
  log(g, `${me.name} holds a ${roleName(phase.claimedRole)} and loses the challenge.`);
  dossierOf(g, me.id).caught += 1;
  const shown = me.cards[cardIndex].role;
  revealCard(g, me, cardIndex);
  // Gave up the other card: the table now knows what the last one is.
  if (shown !== phase.claimedRole && isAlive(me)) noteHolds(g, me.id, phase.claimedRole);
  if (checkGameOver(g)) return;
  log(g, `${ACTIONS[phase.act.type].label} fails. The coins stay in the Alms box.`);
  return endTurn(g);
}

/**
 * The character a player may not give up right now: the one a pending Denounce of them names,
 * while they lose a card for challenging it and wrongly. The challenge costs a card of its own,
 * and the Denounce still goes ahead after it (otherwise calling it would cost the target nothing).
 */
export function spared(p: Player, next: Next): Role | null {
  if (next.kind === "endTurn" || next.kind === "beginTurn" || next.act.type !== "denounce" || next.act.targetId !== p.id) return null;
  return next.act.role ?? null;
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
    forgetCard(g, me.id);
    if (g.poison) delete g.poison[me.id];
    log(g, `${me.name} has been exiled.`);
    announceHouses(g);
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
        blockStands(g, phase.act, getPlayer(g, phase.block.blockerId));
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
          blockStands(g, phase.act, getPlayer(g, phase.defenderId));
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

    case "masquerade":
    case "antidote":
      // The Rival Court: the one choosing walked out; their turn ends with them.
      if (gone(phase.type === "masquerade" ? phase.act.actorId : phase.playerId)) return endTurn(g);
      return;

    case "showCard":
      // Rose & Thorn: the Confessor, or the player who was to show a card, walked out.
      if (gone(phase.act.actorId) || gone(phase.act.targetId)) return endTurn(g);
      return;

    case "examine":
      if (gone(phase.act.actorId)) return endTurn(g);
      // The card went face up with the rest of their hand: nothing left to leave or swap.
      if (gone(phase.act.targetId)) return finishQuestion(g, getPlayer(g, phase.act.actorId));
      return;
  }
}

// ---------- The Rival Court (variant "rival-court"; see lib/variants/rivalCourt.ts) ----------

function startRivalCourt(g: Game): void {
  g.court = courtRoles(g);
  g.poison = {};
  g.maskNotes = [];
  g.swaps = {};
  log(g, `The Court: ${g.court.map(roleName).join(", ")}.`);
}

export function isPoisoned(g: Game, playerId: string): boolean {
  return !!g.poison && playerId in g.poison;
}

/** Someone's card changed or was lost: whatever anyone privately knew about it is void. */
function forgetCard(g: Game, playerId: string, cardIndex?: number) {
  if (!g.maskNotes?.length) return;
  g.maskNotes = g.maskNotes.filter((n) => !(n.subject === playerId && (cardIndex === undefined || n.cardIndex === cardIndex)));
}

function addNote(g: Game, viewer: string, subject: string, cardIndex: number, role: Role) {
  forgetCard(g, subject, cardIndex);
  (g.maskNotes ??= []).push({ viewer, subject, cardIndex, role });
}

/** Could `target` claim a Castellan's Ransom against a Coup? Only with one in the Court and the coins to pay. */
function canRansom(g: Game, target: Player): boolean {
  return isRivalCourt(g) && blockersOf(g, "coup").length > 0 && target.coins >= RANSOM_PRICE;
}

/** The Ransom stood: it is paid now (as far as the purse goes), and the Coup's coins stay spent. */
function payRansom(g: Game, blocker: Player): void {
  const paid = Math.min(RANSOM_PRICE, blocker.coins);
  blocker.coins -= paid;
  log(g, `${blocker.name} pays ${paid} in ransom. The Coup is turned away.`);
}

function resolveRival(g: Game, act: Act, actor: Player, target?: Player): void {
  switch (act.type) {
    case "collect": {
      const lost = g.players.reduce((n, p) => n + p.cards.filter((c) => c.revealed).length, 0);
      const amount = collectAmount(lost);
      actor.coins += amount;
      log(g, `${actor.name} collects on the ruin of others (+${amount}).`);
      return endTurn(g);
    }
    case "waylay": {
      const amount = target && isAlive(target) ? waylayAmount(target.coins) : 0;
      if (target) target.coins -= amount;
      actor.coins += amount;
      log(g, `${actor.name} waylays ${target?.name ?? "nobody"} and takes ${amount} coin${amount === 1 ? "" : "s"}.`);
      return endTurn(g);
    }
    case "poison":
      if (target && isAlive(target) && !isPoisoned(g, target.id)) {
        (g.poison ??= {})[target.id] = actor.id;
        log(g, `${target.name} is poisoned: at the start of their turn, pay ${ANTIDOTE_PRICE} or lose an influence.`);
      }
      return endTurn(g);
    case "masquerade":
    case "masqueradeCourt": {
      if (act.type === "masquerade" && (!target || !isAlive(target))) {
        log(g, `The Masquerade finds nobody to trade with.`);
        return endTurn(g);
      }
      const live = actor.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
      if (live.length === 1) return masquerade(g, actor, live[0].i, target);
      g.phase = { type: "masquerade", act };
      return;
    }
  }
  return endTurn(g);
}

function give(g: Game, me: Player, cardIndex: number): void {
  const phase = g.phase;
  if (phase.type !== "masquerade" || phase.act.actorId !== me.id) throw new GameError("You aren't masquerading");
  const card = me.cards[cardIndex];
  if (!card || card.revealed) throw new GameError("Choose one of your face-down cards");
  if (phase.act.type === "masqueradeCourt") return masquerade(g, me, cardIndex);
  const target = getPlayer(g, phase.act.targetId);
  if (!isAlive(target)) {
    log(g, `The Masquerade finds nobody to trade with.`);
    return endTurn(g);
  }
  masquerade(g, me, cardIndex, target);
}

/**
 * Changeling: `actor` gives card `giveIndex` to `target` and takes one of theirs at random. With no
 * target it is a Masquerade with the Court: one card drawn at random from the Court, and the card
 * given shuffled back in (after the draw, so it never comes straight back).
 */
function masquerade(g: Game, actor: Player, giveIndex: number, target?: Player): void {
  const gave = actor.cards[giveIndex].role;
  if (!target) {
    const got = drawFromCourt(g, 1)[0];
    if (!got) {
      log(g, `The Masquerade finds nobody to trade with.`);
      return endTurn(g);
    }
    actor.cards[giveIndex].role = got;
    returnToCourt(g, [gave]);
    log(g, `${actor.name} trades a card with the Court.`);
    forgetCard(g, actor.id, giveIndex);
    (g.swaps ??= {})[actor.id] = { id: g.logSeq, gave, got };
    noteHandChanged(g, actor.id, 0.6);
    return endTurn(g);
  }
  const theirs = target.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  const takeIndex = theirs[randomInt(theirs.length)].i;
  const got = target.cards[takeIndex].role;
  actor.cards[giveIndex].role = got;
  target.cards[takeIndex].role = gave;
  log(g, `${actor.name} trades a card with ${target.name}.`);
  // Each now knows one card the other holds: the one they just handed over.
  addNote(g, actor.id, target.id, takeIndex, gave);
  addNote(g, target.id, actor.id, giveIndex, got);
  g.swaps ??= {};
  g.swaps[actor.id] = { id: g.logSeq, withId: target.id, gave, got };
  g.swaps[target.id] = { id: g.logSeq, withId: actor.id, gave: got, got: gave };
  // One card each changed hands: older reads of both fade, but less than after an Exchange.
  noteHandChanged(g, actor.id, 0.6);
  noteHandChanged(g, target.id, 0.6);
  endTurn(g);
}

/** Start of a poisoned player's turn: pay for the antidote if they can, or lose a card. */
function poisonTakesHold(g: Game): void {
  const p = getPlayer(g, g.currentPlayerId);
  if (p.coins >= ANTIDOTE_PRICE) {
    g.phase = { type: "antidote", playerId: p.id };
    return;
  }
  delete g.poison![p.id];
  log(g, `${p.name} cannot pay for the antidote.`);
  return loseInfluence(g, p, `You were poisoned and could not pay ${ANTIDOTE_PRICE} for the antidote.`, { kind: "beginTurn" });
}

function antidote(g: Game, me: Player, pay: boolean): void {
  const phase = g.phase;
  if (phase.type !== "antidote" || phase.playerId !== me.id) throw new GameError("You aren't poisoned");
  if (pay && me.coins < ANTIDOTE_PRICE) throw new GameError(`The antidote costs ${ANTIDOTE_PRICE} coins`);
  if (g.poison) delete g.poison[me.id];
  if (pay) {
    me.coins -= ANTIDOTE_PRICE;
    log(g, `${me.name} pays ${ANTIDOTE_PRICE} for the antidote.`);
    g.phase = { type: "action" };
    return;
  }
  log(g, `${me.name} refuses the antidote.`);
  return loseInfluence(g, me, "You refused the antidote and the poison took hold.", { kind: "beginTurn" });
}
