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
  CONSULT_DRAW,
  HOUSES,
  QUESTION_PAY,
  claimOf,
  otherHouse,
  type ActionType,
  type House,
  type Role,
} from "./roles";
import {
  dossierOf,
  noteCardChanged,
  noteCaught,
  noteChallenge,
  noteCleared,
  noteConversion,
  noteDeclinedBlock,
  noteDenied,
  noteFaced,
  noteHandChanged,
  noteHolds,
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
  /** Public allegiance, dealt at the start of each game. */
  house?: House;
}

/**
 * Cards shown publicly to win a challenge, before they are shuffled back into the Court.
 * "proof": one card proving a claim (`role`). "clean": a Pilfer challenged and won, so the
 * whole face-down hand (`roles`) is shown to prove there is no Magnate in it.
 */
export interface Flash {
  id: number;
  playerId: string;
  role: Role;
  roles?: Role[];
  kind?: "proof" | "clean";
}

/**
 * A card one player has privately seen in another's hand (by Questioning them). Kept for every
 * player, bot or human, until that card changes or is lost.
 */
export interface Note {
  cardIndex: number;
  role: Role;
}

export interface Act {
  type: ActionType;
  actorId: string;
  targetId?: string;
  /** Denounce: the character named. */
  role?: Role;
  /** Target already chose "allow" before a challenge interrupted the window. */
  targetDeclinedBlock?: boolean;
}

export interface Block {
  blockerId: string;
  role: Role;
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
      /** The claim was "I hold no claimedRole" (Pilfer): the defender is wrong if they hold one. */
      inverted?: boolean;
    }
  | { type: "loseInfluence"; playerId: string; reason: string; next: Next }
  | { type: "exchange"; act: Act; options: Role[]; keepCount: number }
  /**
   * A Question landed on a face-down card chosen at random. The Confessor looks at it (only they
   * see `role`; everyone sees which card it is) and leaves it or has it swapped.
   */
  | { type: "examine"; act: Act; cardIndex: number; role: Role }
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
  /** Coins in the Alms box, fed by Defect and Sway, emptied by Pilfer. Public. */
  alms?: number;
  /**
   * What each player has privately seen of another's hand: notes[viewer][subject]. Each player's
   * view carries their own entry only (you.known); the bots read theirs.
   */
  notes?: Record<string, Record<string, Note[]>>;
  /** Whether the table was last announced as a free-for-all (everyone living in one house). */
  freeForAll?: boolean;
}

export type Move =
  | { type: "start" }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  | { type: "addBot" }
  | { type: "rematch" }
  /** `role`: the character named by a Denounce (required for it, ignored otherwise). */
  | { type: "action"; action: ActionType; targetId?: string; role?: Role }
  | { type: "pass" }
  | { type: "challenge" }
  | { type: "block"; role: Role }
  | { type: "reveal"; cardIndex: number }
  | { type: "exchange"; keep: number[] }
  /** Questioning: leave the card you saw, or make them swap it with the Court. */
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

// ---------- houses ----------

export function houseOf(p: Player): House {
  return p.house ?? "rose";
}

/** Everyone still in the game shares one house: then nobody is protected by it. */
export function freeForAll(g: Game): boolean {
  const alive = alivePlayers(g);
  return alive.every((p) => houseOf(p) === houseOf(alive[0]));
}

/**
 * The one house rule: may `actor` act against `target` (Coup, Assassinate, Steal, Question,
 * Denounce, or block their Foreign Aid)? Never against yourself or the exiled, and never against your own
 * house unless the whole table is in one house.
 */
export function canTarget(g: Game, actor: Player, target: Player): boolean {
  if (target.id === actor.id || !isAlive(target)) return false;
  return freeForAll(g) || houseOf(actor) !== houseOf(target);
}

/** Players `p` may aim `action` at right now. */
export function legalTargets(g: Game, p: Player, action: ActionType): Player[] {
  const info = ACTIONS[action];
  if (!info.needsTarget) return [];
  return g.players.filter((t) => (info.hostile ? canTarget(g, p, t) : t.id !== p.id && isAlive(t)));
}

/** Logs when the table becomes, or stops being, a free-for-all. */
function announceHouses(g: Game) {
  const ffa = freeForAll(g);
  if (g.freeForAll === ffa) return;
  g.freeForAll = ffa;
  const alive = alivePlayers(g);
  if (alive.length < 2) return;
  if (ffa) log(g, `Everyone left stands with the ${HOUSES[houseOf(alive[0])].name}. No house protects anyone now.`);
  else log(g, `The houses are divided again. No one may act against their own house.`);
}

function flipHouse(p: Player) {
  p.house = otherHouse(houseOf(p));
}

// ---------- private notes ----------

/** Forget what anyone privately saw of `playerId`'s hand (one card, or all of it). */
function forget(g: Game, playerId: string, cardIndex?: number) {
  for (const bySubject of Object.values(g.notes ?? {})) {
    const list = bySubject[playerId];
    if (!list) continue;
    const kept = cardIndex === undefined ? [] : list.filter((n) => n.cardIndex !== cardIndex);
    if (kept.length) bySubject[playerId] = kept;
    else delete bySubject[playerId];
  }
}

function remember(g: Game, viewerId: string, subjectId: string, note: Note) {
  const bySubject = ((g.notes ??= {})[viewerId] ??= {});
  bySubject[subjectId] = [...(bySubject[subjectId] ?? []).filter((n) => n.cardIndex !== note.cardIndex), note];
}

/**
 * The face-down cards of `subjectId` that `viewerId` has privately seen and that are still what
 * they were. Only ever for the viewer's own eyes (their view, or a bot's own reasoning).
 */
export function notesOn(g: Game, viewerId: string, subjectId: string): Note[] {
  const subject = g.players.find((p) => p.id === subjectId);
  if (!subject) return [];
  return (g.notes?.[viewerId]?.[subjectId] ?? []).filter((n) => subject.cards[n.cardIndex] && !subject.cards[n.cardIndex].revealed);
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
  g.alms = 0;
  g.notes = {};
  // The winner of the last game starts; otherwise pick at random.
  const starter =
    g.players.find((p) => p.id === g.lastWinnerId) ?? g.players[Math.floor(Math.random() * g.players.length)];
  g.currentPlayerId = starter.id;
  if (g.players.length === 2) starter.coins = 1;
  // Houses alternate around the table, starting with the Rose for whoever goes first.
  const s = g.players.indexOf(starter);
  g.players.forEach((_, i) => {
    g.players[(s + i) % g.players.length].house = i % 2 === 0 ? "rose" : "thorn";
  });
  g.freeForAll = freeForAll(g);
  g.phase = { type: "action" };
  log(g, `The game begins. ${starter.name} goes first.`);
  const sworn = (h: House) =>
    g.players
      .filter((p) => p.house === h)
      .map((p) => p.name)
      .join(", ");
  log(g, `With the Rose: ${sworn("rose")}. With the Thorn: ${sworn("thorn")}.`);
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
      g.alms = 0;
      g.notes = {};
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


    case "examine":
      return examine(g, me, move.swap);
  }
  throw new GameError("Unknown move");
}

// ---------- actions ----------

export function availableActions(g: Game, p: Player): ActionType[] {
  if (g.phase.type !== "action" || g.currentPlayerId !== p.id) return [];
  if (p.coins >= MUST_COUP_AT) return ["coup"];
  return (Object.keys(ACTIONS) as ActionType[]).filter(
    (a) =>
      p.coins >= ACTIONS[a].cost &&
      (a !== "pilfer" || (g.alms ?? 0) > 0) &&
      (!ACTIONS[a].needsTarget || legalTargets(g, p, a).length > 0),
  );
}

function declareAction(g: Game, me: Player, type: ActionType, targetId?: string, named?: Role): void {
  if (g.phase.type !== "action") throw new GameError("Not the time to take an action");
  if (g.currentPlayerId !== me.id) throw new GameError("It's not your turn");
  const info = ACTIONS[type];
  if (!info) throw new GameError("Unknown action");
  if (!availableActions(g, me).includes(type)) {
    if (me.coins >= MUST_COUP_AT) throw new GameError(`With ${MUST_COUP_AT}+ coins you must Coup`);
    if (type === "pilfer" && !(g.alms ?? 0)) throw new GameError("The Alms box is empty");
    throw new GameError("You can't afford that");
  }

  const act: Act = { type, actorId: me.id };
  let target: Player | undefined;
  if (info.needsTarget) {
    target = g.players.find((p) => p.id === targetId);
    if (!target || target.id === me.id || !isAlive(target)) throw new GameError("Choose a valid target");
    if (info.hostile && !canTarget(g, me, target)) throw new GameError("You can't act against your own house");
    act.targetId = target.id;
  }
  if (type === "denounce") {
    if (!named || !ALL_ROLES.includes(named)) throw new GameError("Name a character to denounce");
    act.role = named;
  }

  me.coins -= info.cost;
  if (info.toAlms) g.alms = (g.alms ?? 0) + info.cost;

  const t = target?.name;
  const box = g.alms ?? 0;
  const desc: Record<ActionType, string> = {
    income: `${me.name} takes Income (+1).`,
    foreignAid: `${me.name} attempts Foreign Aid.`,
    coup: `${me.name} pays 7 and launches a Coup against ${t}.`,
    defect: `${me.name} pays 1 into the Alms box to defect.`,
    sway: `${me.name} pays 2 into the Alms box to sway ${t}.`,
    pilfer: `${me.name} claims to hold no Magnate and reaches for the Alms box (${box} coin${box === 1 ? "" : "s"}).`,
    tax: `${me.name} claims Magnate to collect Tax.`,
    assassinate: `${me.name} claims Shade and pays 3 to assassinate ${t}.`,
    steal: `${me.name} claims Corsair to steal from ${t}.`,
    consult: `${me.name} claims Confessor to consult the Court.`,
    question: `${me.name} claims Confessor to question ${t}.`,
    denounce: `${me.name} claims Confessor and pays ${info.cost} to denounce ${t} as a ${named ? roleName(named) : ""}.`,
  };
  log(g, desc[type]);

  const claim = claimOf(type);
  if (!claim && info.blockers === "none") {
    // Income, Coup, Defect and Sway cannot be challenged or blocked.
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
      const drawn = g.deck.splice(0, Math.min(CONSULT_DRAW, g.deck.length));
      const hand = actor.cards.filter((c) => !c.revealed).map((c) => c.role);
      g.phase = { type: "exchange", act, options: [...hand, ...drawn], keepCount: hand.length };
      return;
    }
    case "question": {
      // Nothing left to look at (the target lost their last card challenging): the coin is still paid.
      if (!target || !isAlive(target)) return payQuestion(g, actor);
      // The game picks the card, not the target.
      const live = target.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
      const { i: cardIndex } = live[Math.floor(Math.random() * live.length)];
      const role = target.cards[cardIndex].role;
      remember(g, actor.id, target.id, { cardIndex, role });
      log(g, `${actor.name} looks at ${target.name}'s ${cardPlace(target, cardIndex)}.`);
      g.phase = { type: "examine", act, cardIndex, role };
      return;
    }
    case "denounce": {
      // The target lost their last card challenging: the coins are spent all the same.
      if (!target || !isAlive(target) || !act.role) return endTurn(g);
      const named = roleName(act.role);
      log(g, `${actor.name} denounces ${target.name} as a ${named}.`);
      const hit = target.cards.findIndex((c) => !c.revealed && c.role === act.role);
      if (hit < 0) {
        log(g, `${target.name} is no ${named}. The ${ACTIONS.denounce.cost} coins are lost.`);
        noteCleared(g, target.id, act.role);
        return endTurn(g);
      }
      revealCard(g, target, hit);
      return endTurn(g);
    }
  }
}

/** Which card, as the table sees the hand: "left card", "right card", or "last card". */
function cardPlace(p: Player, cardIndex: number): string {
  if (influence(p) === 1) return "last card";
  return cardIndex === 0 ? "left card" : "right card";
}

/** A Question is done: the Confessor takes its coin and the turn passes. */
function payQuestion(g: Game, actor: Player): void {
  actor.coins += QUESTION_PAY;
  log(g, `${actor.name} takes ${QUESTION_PAY} coin for the Question (+${QUESTION_PAY}).`);
  endTurn(g);
}

function examine(g: Game, me: Player, swap: boolean): void {
  const phase = g.phase;
  if (phase.type !== "examine" || phase.act.actorId !== me.id) throw new GameError("You aren't questioning anyone");
  const target = getPlayer(g, phase.act.targetId);
  const card = target.cards[phase.cardIndex];
  if (swap && card && !card.revealed) {
    g.deck.push(card.role);
    shuffle(g.deck);
    card.role = g.deck.pop()!;
    forget(g, target.id, phase.cardIndex);
    noteCardChanged(g, target.id, influence(target));
    log(g, `${me.name} makes ${target.name} swap that card with the Court.`);
  } else {
    log(g, `${me.name} hands the card back to ${target.name}.`);
  }
  payQuestion(g, me);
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
  log(g, `${me.name} consults the Court and returns a card.`);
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
      noteDeclinedBlock(g, me.id, info.blockedBy, DECLINE_TELL[phase.act.type] ?? 0.6);
    if (phase.awaiting.length === 0) {
      const claim = claimOf(phase.act.type);
      if (phase.challengeAllowed && claim) {
        if (claim.inverted) noteDenied(g, phase.act.actorId, claim.role);
        else noteStood(g, phase.act.actorId, claim.role);
      }
      resolveAction(g, phase.act);
    }
    return;
  }
  if (phase.type === "respondBlock") {
    if (!phase.awaiting.includes(me.id)) throw new GameError("You've already responded");
    phase.awaiting = phase.awaiting.filter((id) => id !== me.id);
    if (phase.awaiting.length === 0) {
      const blocker = getPlayer(g, phase.block.blockerId);
      noteStood(g, blocker.id, phase.block.role);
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
  // Blocking is acting against the actor: not open against your own house.
  if (info.blockers === "anyone") return canTarget(g, p, getPlayer(g, phase.act.actorId)) ? info.blockedBy : [];
  if (info.blockers === "target" && phase.act.targetId === p.id) return info.blockedBy;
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
    if (act.targetId && act.targetId !== me.id && !phase.awaiting.includes(act.targetId)) {
      act.targetDeclinedBlock = true;
    }
    if (claim.inverted) {
      log(g, `${me.name} challenges ${actor.name}'s Pilfer: ${actor.name} must hold no ${roleName(claim.role)}.`);
      return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole: claim.role, inverted: true });
    }
    log(g, `${me.name} challenges ${actor.name}'s ${roleName(claim.role)}.`);
    return startChallenge(g, { act, challengerId: me.id, defenderId: actor.id, claimedRole: claim.role });
  }
  if (phase.type === "respondBlock") {
    const blocker = getPlayer(g, phase.block.blockerId);
    log(g, `${me.name} challenges ${blocker.name}'s ${roleName(phase.block.role)}.`);
    return startChallenge(g, {
      act: phase.act,
      block: phase.block,
      challengerId: me.id,
      defenderId: blocker.id,
      claimedRole: phase.block.role,
    });
  }
}

function block(g: Game, me: Player, role: Role): void {
  const phase = g.phase;
  if (phase.type !== "respondAction") throw new GameError("Nothing to block");
  if (!blockOptions(g, me).includes(role)) throw new GameError("You can't block that way");
  const actor = getPlayer(g, phase.act.actorId);
  log(g, `${me.name} blocks ${actor.name}'s ${ACTIONS[phase.act.type].label} claiming ${roleName(role)}.`);
  // Nobody challenged the action's own claim before the block came in.
  const claim = ACTIONS[phase.act.type].claim;
  if (phase.challengeAllowed && claim) noteStood(g, actor.id, claim);
  const others = alivePlayers(g)
    .filter((p) => p.id !== me.id)
    .map((p) => p.id);
  noteFaced(g, others);
  g.phase = { type: "respondBlock", act: phase.act, block: { blockerId: me.id, role }, awaiting: others };
}

// ---------- challenges & influence ----------

function startChallenge(
  g: Game,
  c: { act: Act; block?: Block; challengerId: string; defenderId: string; claimedRole: Role; inverted?: boolean },
) {
  g.phase = { type: "challengeDefense", ...c };
  const defender = getPlayer(g, c.defenderId);
  const live = defender.cards.map((card, i) => ({ card, i })).filter((x) => !x.card.revealed);
  if (c.inverted) {
    // "I hold no Magnate": nothing to choose when it is true, and nothing but a card to lose
    // when it is false. Only a liar with two cards has a decision (which one to give up).
    if (!live.some((x) => x.card.role === c.claimedRole)) return clearDenial(g, defender);
    if (live.length === 1) reveal(g, defender, live[0].i);
    return;
  }
  // With a single card that can't prove the claim there's no decision to make.
  if (live.length === 1 && live[0].card.role !== c.claimedRole) {
    reveal(g, defender, live[0].i);
  }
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
  g.deck.push(...roles);
  shuffle(g.deck);
  for (const c of live) c.role = g.deck.pop()!;
  forget(g, me.id);
  noteProven(g, me.id, phase.claimedRole);
  noteHandChanged(g, me.id);
  const challenger = getPlayer(g, phase.challengerId);
  return loseInfluence(g, challenger, `You lost a challenge against ${me.name}.`, { kind: "continueAction", act: phase.act });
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

    if (phase.inverted) {
      // Only reached when the defender does hold the character they denied.
      log(g, `${me.name} holds a ${roleName(phase.claimedRole)} and loses the challenge.`);
      dossierOf(g, me.id).caught += 1;
      const shown = card.role;
      revealCard(g, me, cardIndex);
      // Gave up the other card: the table now knows what the last one is.
      if (shown !== phase.claimedRole && isAlive(me)) noteHolds(g, me.id, phase.claimedRole);
      if (checkGameOver(g)) return;
      log(g, `${ACTIONS[phase.act.type].label} fails. The coins stay in the Alms box.`);
      return endTurn(g);
    }

    if (card.role === phase.claimedRole) {
      // Proven: shuffle the card back into the Court and draw a replacement.
      log(g, `${me.name} reveals ${roleName(card.role)} and wins the challenge.`);
      noteProven(g, me.id, card.role);
      g.flash = { id: g.logSeq, playerId: me.id, role: card.role, kind: "proof" };
      g.deck.push(card.role);
      shuffle(g.deck);
      card.role = g.deck.pop()!;
      forget(g, me.id, cardIndex);
      let next: Next;
      if (phase.block) {
        log(g, `${me.name}'s block stands. ${ACTIONS[phase.act.type].label} fails.`);
        next = { kind: "endTurn" };
      } else {
        next = { kind: "continueAction", act: phase.act };
      }
      const goesAhead = !phase.block && phase.act.type === "denounce" && phase.act.targetId === challenger.id;
      return loseInfluence(
        g,
        challenger,
        `You lost a challenge against ${me.name}.${goesAhead ? " The Denounce still goes ahead." : ""}`,
        next,
      );
    }

    // Failed (or declined) to prove: the revealed card is the lost influence.
    log(g, `${me.name} cannot prove the ${roleName(phase.claimedRole)} and loses the challenge.`);
    noteCaught(g, me.id, phase.claimedRole);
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

/**
 * The character a player may not give up right now: the one a pending Denounce of them names,
 * while they lose a card for challenging it and wrongly. The challenge costs a card of its own,
 * and the Denounce still goes ahead after it (otherwise calling it would cost the target nothing).
 */
export function spared(p: Player, next: Next): Role | null {
  if (next.kind === "endTurn" || next.act.type !== "denounce" || next.act.targetId !== p.id) return null;
  return next.act.role ?? null;
}

function loseInfluence(g: Game, p: Player, reason: string, next: Next): void {
  if (!isAlive(p)) return runNext(g, next);
  let live = p.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed);
  const kept = spared(p, next);
  if (kept && live.some((x) => x.c.role !== kept)) live = live.filter((x) => x.c.role !== kept);
  // Only one card it can be: no decision to make.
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
