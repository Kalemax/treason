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
import { actionsInPlay, blockersOf, costOf, courtRoles } from "./rules";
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
  /** Rose & Thorn: public allegiance, dealt at the start of each game. */
  house?: House;
}

/** A card shown publicly to prove a claim, before it is shuffled back into the Court. */
export interface Flash {
  id: number;
  playerId: string;
  role: Role;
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
      /** Rose & Thorn: the claim was "I hold no claimedRole" (Pilfer): the defender is wrong if they hold one. */
      inverted?: boolean;
    }
  | { type: "loseInfluence"; playerId: string; reason: string; next: Next }
  | { type: "exchange"; act: Act; options: Role[]; keepCount: number }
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
  return actionsInPlay(g).filter((a) => p.coins >= costOf(g, a, p) && (!rosesAndThorns(g) || houseActionOpen(g, p, a)));
}

function declareAction(g: Game, me: Player, type: ActionType, targetId?: string, named?: Role): void {
  if (g.phase.type !== "action") throw new GameError("Not the time to take an action");
  if (g.currentPlayerId !== me.id) throw new GameError("It's not your turn");
  const info = ACTIONS[type];
  if (!info) throw new GameError("Unknown action");
  if (!availableActions(g, me).includes(type)) {
    if (me.coins >= MUST_COUP_AT) throw new GameError(`With ${MUST_COUP_AT}+ coins you must Coup`);
    if (type === "pilfer" && rosesAndThorns(g) && !g.alms) throw new GameError("The Alms box is empty");
    throw new GameError("You can't afford that");
  }

  const act: Act = { type, actorId: me.id };
  let target: Player | undefined;
  if (info.needsTarget) {
    target = g.players.find((p) => p.id === targetId);
    if (!target || target.id === me.id || !isAlive(target)) throw new GameError("Choose a valid target");
    if (isHostile(type) && !canTarget(g, me, target)) throw new GameError("You can't act against your own house");
    act.targetId = target.id;
  }
  if (type === "denounce") {
    if (!named || !courtRoles(g).includes(named)) throw new GameError("Name a character to denounce");
    act.role = named;
  }

  const cost = costOf(g, type, me);
  me.coins -= cost;
  if (info.toAlms) g.alms = (g.alms ?? 0) + cost;

  const t = target?.name;
  const box = g.alms ?? 0;
  const desc: Record<ActionType, string> = {
    income: `${me.name} takes Income (+1).`,
    foreignAid: `${me.name} attempts Foreign Aid.`,
    coup: `${me.name} pays 7 and launches a Coup against ${t}.`,
    tax: `${me.name} claims Magnate to collect Tax.`,
    assassinate: `${me.name} claims Shade and pays 3 to assassinate ${t}.`,
    steal: `${me.name} claims Corsair to steal from ${t}.`,
    exchange: `${me.name} claims Envoy to exchange with the Court.`,
    defect: `${me.name} pays 1 into the Alms box to defect.`,
    sway: `${me.name} pays 2 into the Alms box to sway ${t}.`,
    pilfer: `${me.name} claims to hold no Magnate and reaches for the Alms box (${box} coin${box === 1 ? "" : "s"}).`,
    consult: `${me.name} claims Confessor to consult the Court.`,
    question: `${me.name} claims Confessor to question ${t}.`,
    denounce: `${me.name} claims Confessor and pays ${cost} to denounce ${t} as a ${named ? roleName(named) : ""}.`,
  };
  log(g, desc[type]);

  const claim = claimOf(type);
  if (!claim && info.blockers === "none") {
    // Income and Coup (and Defect and Sway) cannot be challenged or blocked.
    return resolveAction(g, act);
  }

  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  if (claim) noteFaced(g, others);
  g.phase = { type: "respondAction", act, awaiting: others, challengeAllowed: !!claim };
}

/** Called after an action's claim has survived (or skipped) the challenge stage. */
function continueAction(g: Game, act: Act): void {
  const info = ACTIONS[act.type];
  if (info.blockers === "target" && act.targetId && !act.targetDeclinedBlock) {
    const target = getPlayer(g, act.targetId);
    if (isAlive(target)) {
      g.phase = { type: "respondAction", act, awaiting: [target.id], challengeAllowed: false };
      return;
    }
  }
  resolveAction(g, act);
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
        );
      }
      return endTurn(g);
    case "exchange": {
      const drawn = drawFromCourt(g, 2);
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
      noteDeclinedBlock(g, me.id, blockersOf(g, phase.act.type), DECLINE_TELL[phase.act.type] ?? 0.6);
    if (phase.awaiting.length === 0) {
      if (phase.challengeAllowed && info.claim) noteStood(g, phase.act.actorId, info.claim);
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
      noteStoodAny(g, blocker.id, phase.block.anyOf ?? [phase.block.role]);
      log(g, `${blocker.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
      endTurn(g);
    }
    return;
  }
  throw new GameError("Nothing to respond to");
}

/** How loudly passing up a block says "I don't hold the blocker" (see lib/dossier.ts). */
const DECLINE_TELL: Partial<Record<ActionType, number>> = { assassinate: 2.5, steal: 0.9, foreignAid: 0.12 };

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
  // Rose & Thorn: blocking is acting against the actor, so not open against your own house.
  if (info.blockers === "anyone" && rosesAndThorns(g) && !canTarget(g, p, getPlayer(g, phase.act.actorId))) return [];
  if (info.blockers === "anyone") return blockersOf(g, phase.act.type);
  if (info.blockers === "target" && phase.act.targetId === p.id) return blockersOf(g, phase.act.type);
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
    if (act.targetId && act.targetId !== me.id && !phase.awaiting.includes(act.targetId)) {
      act.targetDeclinedBlock = true;
    }
    if (claim.inverted) {
      log(g, `${me.name} challenges ${actor.name}'s ${ACTIONS[act.type].label}: ${actor.name} must hold no ${roleName(claimedRole)}.`);
      return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole, inverted: true });
    }
    log(g, `${me.name} challenges ${actor.name}'s ${roleName(claimedRole)}.`);
    return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole });
  }
  if (phase.type === "respondBlock") {
    const blocker = getPlayer(g, phase.block.blockerId);
    const anyOf = phase.block.anyOf ?? [phase.block.role];
    log(g, `${me.name} challenges ${blocker.name}'s ${claimName(anyOf)}.`);
    return startChallenge(g, {
      act: phase.act,
      block: phase.block,
      challengerId: me.id,
      defenderId: blocker.id,
      claimedRole: phase.block.role,
      ...(anyOf.length > 1 ? { anyOf } : {}),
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
  log(g, `${me.name} blocks ${actor.name}'s ${ACTIONS[phase.act.type].label} claiming ${claimName(anyOf)}.`);
  // Nobody challenged the action's own claim before the block came in.
  const claim = ACTIONS[phase.act.type].claim;
  if (phase.challengeAllowed && claim) noteStood(g, actor.id, claim);
  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  noteFaced(g, others);
  g.phase = {
    type: "respondBlock",
    act: phase.act,
    block: { blockerId: me.id, role: role ?? anyOf[0], ...(anyOf.length > 1 ? { anyOf } : {}) },
    awaiting: others,
  };
}

// ---------- challenges & influence ----------

function startChallenge(
  g: Game,
  c: { act: Act; block?: Block; challengerId: string; defenderId: string; claimedRole: Role; anyOf?: Role[]; inverted?: boolean },
) {
  g.phase = { type: "challengeDefense", ...c };
  const defender = getPlayer(g, c.defenderId);
  // With a single card that can't prove the claim there's no decision to make.
  const live = defender.cards.map((card, i) => ({ card, i })).filter((x) => !x.card.revealed);
  if (c.inverted) {
    // "I hold no Magnate": nothing to choose when it is true, and nothing but a card to lose
    // when it is false. Only a liar with two cards has a decision (which one to give up).
    if (!live.some((x) => x.card.role === c.claimedRole)) return clearDenial(g, defender);
    if (live.length === 1) reveal(g, defender, live[0].i);
    return;
  }
  if (live.length === 1 && !provenBy(c).includes(live[0].card.role)) {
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
    revealCard(g, me, cardIndex);
    if (checkGameOver(g)) return;
    return runNext(g, phase.next);
  }

  if (phase.type === "challengeDefense") {
    if (phase.defenderId !== me.id) throw new GameError("You aren't being challenged");
    const challenger = getPlayer(g, phase.challengerId);

    if (phase.inverted) return loseDenial(g, me, cardIndex);

    if (provenBy(phase).includes(card.role)) {
      // Proven: shuffle the card back into the Court and draw a replacement.
      log(g, `${me.name} reveals ${roleName(card.role)} and wins the challenge.`);
      noteProven(g, me.id, card.role);
      g.flash = { id: g.logSeq, playerId: me.id, role: card.role };
      returnToCourt(g, [card.role]);
      card.role = drawFromCourt(g, 1)[0];
      forget(g, me.id, cardIndex);
      let next: Next;
      if (phase.block) {
        log(g, `${me.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
        next = { kind: "endTurn" };
      } else {
        next = { kind: "continueAction", act: phase.act };
      }
      // A Denounce whose target called it wrongly still goes ahead (see spared()).
      const goesAhead = !phase.block && phase.act.type === "denounce" && phase.act.targetId === challenger.id;
      return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.${goesAhead ? " The Denounce still goes ahead." : ""}`, next);
    }

    // Failed (or declined) to prove: the revealed card is the lost influence.
    log(g, `${me.name} cannot prove the ${claimName(provenBy(phase))} and loses the challenge.`);
    noteCaught(g, me.id, provenBy(phase));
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
  let live = p.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  // Losing a challenge against a Denounce: the card it names is not yours to give up.
  const kept = spared(p, next);
  if (kept && live.some((x) => x.c.role !== kept)) live = live.filter((x) => x.c.role !== kept);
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
  forget(g, p.id, i);
  log(g, `${p.name} loses influence: ${roleName(p.cards[i].role)} is revealed.`);
  if (!isAlive(p)) {
    p.coins = 0; // coins return to the Treasury
    log(g, `${p.name} has been exiled.`);
    announceHouses(g);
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
  if (next.kind === "endTurn" || next.act.type !== "denounce" || next.act.targetId !== p.id) return null;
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
        log(g, `${getPlayer(g, phase.block.blockerId).name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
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
