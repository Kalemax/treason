// Server-side bots. Bots have no process of their own: whenever a request touches a game whose
// bots are due (see botDueAt), runBots() lets each waiting bot make its move.
//
// How they think. Every decision is a weighing of options in coins, and the choice is drawn at
// random with better options more likely, so a bot is never fully predictable:
//  - They bluff. A claim they can't back is worth its payoff, less the chance of being called
//    times the card they would lose.
//  - They call bluffs on judgement, not certainty. They count cards (their hand plus everything
//    face up) and they read the table (lib/dossier.ts): what you have claimed before, whether you
//    took a hit you could have blocked, whether you have been caught lying, whether you are
//    claiming more characters than you have cards.
//  - They adapt. A table that never challenges gets bluffed more; a known liar gets called more.
// They never look at a hidden card.
import { ACTIONS, ALL_ROLES, COPIES_PER_ROLE, MUST_COUP_AT, STEAL_AMOUNT, TAKE_AMOUNT, type ActionType, type Role } from "./roles";
import {
  applyMove,
  availableActions,
  blockOptions,
  canChallenge,
  isAlive,
  type Act,
  type Game,
  type Move,
  type Phase,
  type Player,
} from "./engine";
import { dossierOf } from "./dossier";

/** Pause before bots act, so humans can follow what happened. */
export const BOT_DELAY_MS = 1500;

/** Every number the bots' judgement rests on. Tuned with `npm run sim`. */
export const TUNE = {
  /** What one of my two cards is worth to me, in coins; and what my last one is. */
  card: 10,
  lastCard: 18,
  /** Knocking out the only other player wins the game. */
  win: 40,
  /** Losing a card of my own stings this much more than the same sum won. */
  caution: 1.3,
  /** How flat the choice between options is (in coins): higher = more random. */
  actionTemp: 0.9,
  responseTemp: 1.2,
  /** Noise on a bot's read of whether a claim is true (log-odds): a hunch, right or wrong. */
  hunch: 0.45,
  /** Standing dislike of an unbacked claim, in coins, before temperament. */
  reluctance: 0.3,
  /** How far temperament moves bluffing and challenging, in coins. */
  nerve: 0.9,
  doubt: 0.9,
  /** Chance one opponent calls a fresh claim, by player count, before anything is known of them. */
  callRate: { 2: 0.12, 3: 0.06, more: 0.04 },
  /** Chance the player being blocked calls the block; higher when the block saves a card. */
  blockCallRate: 0.25,
  killBlockCallRate: 0.34,
  /** How many observed claims the assumed call rate is worth. */
  callRatePrior: 8,
};

/** How much a bot wants to keep each character (higher = keep). */
const KEEP_VALUE: Record<Role, number> = { magnate: 5, shade: 4, corsair: 3, warden: 3, envoy: 2 };

/**
 * What holding two of a character adds over holding one of it and one of something else, when
 * choosing cards to keep. A pair narrows what can be claimed honestly and dies with either
 * card, so only the strong pair powers are worth chasing.
 */
const PAIR_KEEP: Record<Role, number> = { magnate: 2.6, shade: 2.2, warden: 1.6, corsair: 1.2, envoy: 0.3 };

/**
 * Pair claims (two of a character). A true pair is rare, so the table calls these far more
 * often than single claims: PAIR_CALL is the chance one opponent calls a fresh pair claim, by
 * player count, before anything is known of them, and PAIR_BLOCK_CALL the chance the attacker
 * calls a Bulwark. PAIR_RELUCTANCE is the extra standing dislike, in coins, of bluffing one: a
 * caught pair bluff is a card gone for a rare boast.
 */
const PAIR_CALL = { 2: 0.55, 3: 0.35, more: 0.28 };
const PAIR_BLOCK_CALL = 0.55;
const PAIR_RELUCTANCE = 1.2;

/**
 * How much more often each claim is the truth than a bluff, as log-odds, before any read of the
 * player. Cheap, popular bluffs sit low; costly ones sit high.
 */
const ACTION_TRUST: Partial<Record<ActionType, number>> = {
  tax: 1.6,
  assassinate: 2.0,
  steal: 1.8,
  exchange: 1.8,
  // Pair claims: on top of the far lower odds of holding two (see pairProbability).
  windfall: 3.6,
  ambush: 4.3,
  plunder: 4.5,
  grandExchange: 5.0,
};
const BLOCK_TRUST: Partial<Record<ActionType, number>> = { foreignAid: 1.4, steal: 1.1, plunder: 1.1, assassinate: 1.3, coup: 3.6 };
/** How much more a pair claim is believed for each player at the table beyond three. */
const PAIR_CROWD = 0.35;
const DESPERATE_TRUST = 0.2;

/** How far the claim behind `act` can be taken at face value (log-odds). */
export function trustIn(g: Game, act: Act): number {
  return (ACTION_TRUST[act.type] ?? 1) + (ACTIONS[act.type].pair ? pairCrowd(g) : 0);
}

/** How far a block of `act` by `blocker` can be taken at face value (log-odds). */
export function trustInBlock(g: Game, act: Act, blocker: Player): number {
  // A block that is the blocker's only way to stay in the game proves very little.
  if (KILLS.includes(act.type) && liveCards(blocker).length === 1) return DESPERATE_TRUST;
  return (BLOCK_TRUST[act.type] ?? 1) + (ACTIONS[act.type].pairBlock ? pairCrowd(g) : 0);
}

/**
 * A pair bluff has to get past every opponent, so the more of them there are the rarer it is
 * and the likelier a pair claim is true. ACTION_TRUST for pair claims is set for three players.
 */
function pairCrowd(g: Game): number {
  return PAIR_CROWD * (aliveCount(g) - 3);
}

/** Actions that cost the target a card. */
const KILLS: ActionType[] = ["assassinate", "ambush", "coup"];

// ---------------------------------------------------------------- who needs to act

export function pendingBots(g: Game): Player[] {
  const bot = (id?: string | null) => g.players.filter((p) => p.isBot && p.id === id);
  const ph = g.phase;
  switch (ph.type) {
    case "action":
      return bot(g.currentPlayerId);
    case "respondAction":
    case "respondBlock":
      return g.players.filter((p) => p.isBot && ph.awaiting.includes(p.id));
    case "challengeDefense":
      return bot(ph.defenderId);
    case "loseInfluence":
      return bot(ph.playerId);
    case "exchange":
      return bot(ph.act.actorId);
    default:
      return [];
  }
}

/** Call before every save so pollers know when to wake the bots. */
export function scheduleBots(g: Game, now = Date.now()): void {
  g.botDueAt = pendingBots(g).length ? now + BOT_DELAY_MS : null;
}

/**
 * Lets due bots act until the game reaches a new step (so each step stays on screen for a
 * moment) or no bot is waiting. Returns true if anything changed.
 */
export function runBots(g: Game, now = Date.now()): boolean {
  if (!g.botDueAt || g.botDueAt > now) return false;
  const startPhase = g.phase;
  let changed = false;
  for (let i = 0; i < 12; i++) {
    const bot = pendingBots(g)[0];
    if (!bot) break;
    makeBotMove(g, bot);
    changed = true;
    if (g.phase !== startPhase) break;
  }
  return changed;
}

function makeBotMove(g: Game, bot: Player) {
  try {
    applyMove(g, bot.id, chooseMove(g, bot));
  } catch {
    // Never let a bad decision stall the game: fall back to the simplest legal move.
    applyMove(g, bot.id, fallbackMove(g, bot));
  }
}

export function fallbackMove(g: Game, bot: Player): Move {
  const ph = g.phase;
  if (ph.type === "action") {
    if (bot.coins < MUST_COUP_AT) return { type: "action", action: "income" };
    return { type: "action", action: "coup", targetId: opponents(g, bot)[0]?.id };
  }
  if (ph.type === "exchange") return { type: "exchange", keep: Array.from({ length: ph.keepCount }, (_, i) => i) };
  if (ph.type === "challengeDefense" || ph.type === "loseInfluence")
    return { type: "reveal", cardIndex: bot.cards.findIndex((c) => !c.revealed) };
  return { type: "pass" };
}

// ---------------------------------------------------------------- small helpers

function liveCards(p: Player) {
  return p.cards.filter((c) => !c.revealed);
}

function hasRole(p: Player, r: Role) {
  return liveCards(p).some((c) => c.role === r);
}

/** Does `p` really hold what is claimed: one of `r`, or two of it for a pair? */
export function backs(p: Player, r: Role, pair = false): boolean {
  const n = liveCards(p).filter((c) => c.role === r).length;
  return pair ? n >= 2 : n >= 1;
}

function opponents(g: Game, me: Player): Player[] {
  return g.players.filter((p) => p.id !== me.id && isAlive(p));
}

function aliveCount(g: Game): number {
  return g.players.filter(isAlive).length;
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Standard normal sample. */
function gauss(): number {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

interface Option {
  move: Move;
  ev: number;
}

/** Draws an option at random, exponentially favouring higher worth. */
function pick(options: Option[], temp: number): Move {
  const best = Math.max(...options.map((o) => o.ev));
  const weights = options.map((o) => Math.exp((o.ev - best) / temp));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r <= 0) return options[i].move;
  }
  return options[options.length - 1].move;
}

// ---------------------------------------------------------------- reading the table

/**
 * Chance that `claimant` holds none of `role`, by card counting alone: `bot` sees its own hand
 * and every face-up card, and treats the claimant's hidden cards as a random draw from the rest.
 */
export function lieProbability(g: Game, bot: Player, claimant: Player, role: Role): number {
  const known: Role[] = [...liveCards(bot).map((c) => c.role)];
  for (const p of g.players) for (const c of p.cards) if (c.revealed) known.push(c.role);
  const unknownTotal = ALL_ROLES.length * COPIES_PER_ROLE - known.length;
  const unknownOfRole = COPIES_PER_ROLE - known.filter((r) => r === role).length;
  const k = liveCards(claimant).length;
  if (unknownOfRole <= 0) return 1;
  let pNone = 1;
  for (let i = 0; i < k; i++) pNone *= (unknownTotal - unknownOfRole - i) / (unknownTotal - i);
  return Math.max(0, pNone);
}

/**
 * Chance that `claimant` holds two (or more) of `role`, by card counting alone, in the same
 * style as lieProbability: their hidden cards are a random draw from what `bot` cannot see.
 * With nothing known this is about 3%, against about 42% for holding one.
 */
export function pairProbability(g: Game, bot: Player, claimant: Player, role: Role): number {
  const known: Role[] = [...liveCards(bot).map((c) => c.role)];
  for (const p of g.players) for (const c of p.cards) if (c.revealed) known.push(c.role);
  const total = ALL_ROLES.length * COPIES_PER_ROLE - known.length;
  const ofRole = COPIES_PER_ROLE - known.filter((r) => r === role).length;
  const k = liveCards(claimant).length;
  if (k < 2 || ofRole < 2 || total < k) return 0;
  // Hypergeometric: 1 - P(none) - P(exactly one).
  const choose = (n: number, r: number) => {
    if (r < 0 || r > n) return 0;
    let v = 1;
    for (let i = 0; i < r; i++) v = (v * (n - i)) / (i + 1);
    return v;
  };
  const all = choose(total, k);
  const none = choose(total - ofRole, k);
  const one = ofRole * choose(total - ofRole, k - 1);
  return Math.max(0, 1 - (none + one) / all);
}

/** Chance that `subject` holds two of `role` as `viewer` sees it. */
function pairHoldChance(g: Game, viewer: Player, subject: Player, role: Role): number {
  const prior = pairProbability(g, viewer, subject, role);
  if (prior <= 0) return 0;
  return sigmoid(logit(Math.min(prior, 0.999)) + pairRead(g, subject, role));
}

/**
 * What the table has seen that bears on a pair claim (log-odds): a player who keeps claiming
 * that character, has claimed the pair before, or has just picked cards from the Court is more
 * credible; one already caught without the pair is not.
 */
function pairRead(g: Game, p: Player, role: Role): number {
  const d = dossierOf(g, p.id);
  const lean = d.lean[role] ?? 0;
  let x = lean > 0 ? lean * 0.6 : lean * 0.5;
  // A pair claim nobody dared call is the strongest public evidence there is.
  x += 1.1 * Math.min(2, d.pairStood?.[role] ?? 0);
  if (d.swapped) x += 0.7;
  if (d.noPair?.[role]) x -= 1.5;
  return x;
}

/** Chance that `subject` holds `role` as `viewer` sees it: card counting shifted by table reads. */
export function holdChance(g: Game, viewer: Player, subject: Player, role: Role): number {
  const prior = 1 - lieProbability(g, viewer, subject, role);
  if (prior <= 0) return 0;
  if (prior >= 1) return 1;
  return sigmoid(logit(prior) + (dossierOf(g, subject.id).lean[role] ?? 0));
}

/** Distinct characters a player has claimed unchallenged since their hand last changed. */
function storyRoles(g: Game, p: Player): Role[] {
  const stood = dossierOf(g, p.id).stood;
  return (Object.keys(stood) as Role[]).filter((r) => (stood[r] ?? 0) > 0);
}

/**
 * Chance that a claim being made right now is a bluff, as `viewer` judges it. `trust` is how
 * much the claim itself counts as evidence (see ACTION_TRUST). Returns exactly 1 only when
 * every copy is accounted for.
 */
export function suspicion(g: Game, viewer: Player, claimant: Player, role: Role, trust: number, pair = false): number {
  if (pair) return pairSuspicion(g, viewer, claimant, role, trust);
  const prior = 1 - lieProbability(g, viewer, claimant, role);
  if (prior <= 0) return 1;
  const d = dossierOf(g, claimant.id);
  const lean = d.lean[role] ?? 0;
  // A story told before counts for something; one already caught out counts fully against.
  let x = logit(Math.min(prior, 0.999)) + trust + (lean > 0 ? lean * 0.5 : lean);
  // Track record: proven claims earn trust, caught bluffs spend it.
  x += clamp(0.45 * d.proven - 0.35 * d.caught, -1.05, 1.35);
  // Claiming more characters than you have cards means something isn't true.
  if (!d.stood[role]) {
    const excess = storyRoles(g, claimant).length + 1 - liveCards(claimant).length;
    if (excess > 0) x -= 0.35 * excess;
  }
  return clamp(1 - sigmoid(x), 0.001, 0.998);
}

/** Chance that a claim to hold two of `role` is a bluff, as `viewer` judges it. */
function pairSuspicion(g: Game, viewer: Player, claimant: Player, role: Role, trust: number): number {
  const prior = pairProbability(g, viewer, claimant, role);
  if (prior <= 0) return 1;
  const d = dossierOf(g, claimant.id);
  let x = logit(Math.min(prior, 0.999)) + trust + pairRead(g, claimant, role);
  x += clamp(0.45 * d.proven - 0.35 * d.caught, -1.05, 1.35);
  return clamp(1 - sigmoid(x), 0.001, 0.998);
}

function faceUp(g: Game, role: Role): number {
  let n = 0;
  for (const p of g.players) for (const c of p.cards) if (c.revealed && c.role === role) n++;
  return n;
}

/**
 * Chance that somebody challenges if `me` claims `role` now, judged from what the table can see
 * and how each opponent has behaved. For a block, `blocking` is the action being blocked: the
 * player behind it has far more reason to call than anyone else. `pair` is a claim of two;
 * `doomed` is the victim of an unblockable kill on their last card, who has nothing to lose by
 * calling and nearly always will.
 */
export function challengeRisk(g: Game, me: Player, role: Role, blocking?: Act, pair = false, doomed?: Player): number {
  if (faceUp(g, role) >= COPIES_PER_ROLE - (pair ? 1 : 0)) return 1;
  const foes = opponents(g, me);
  const n = foes.length + 1;
  const base = n === 2 ? TUNE.callRate[2] : n === 3 ? TUNE.callRate[3] : TUNE.callRate.more;
  const prior = TUNE.callRatePrior;
  const d = dossierOf(g, me.id);

  // How the claim looks from across the table.
  let heat = 1 + 0.7 * faceUp(g, role);
  const lean = d.lean[role] ?? 0;
  if (lean < -1) heat *= 3;
  else if (lean > 0.5) heat *= 0.65;
  if (!d.stood[role] && storyRoles(g, me).length >= liveCards(me).length) heat *= 1.4;
  heat *= (1 + 0.2 * d.caught) / (1 + 0.2 * d.proven);

  const kill = !!blocking && KILLS.includes(blocking.type);
  // A block that is my only way to stay in the game convinces nobody.
  if (kill && liveCards(me).length === 1) heat *= 1.8;
  if (pair) {
    // Two of a kind is a rare hand: far more doubted, less so after claiming that character
    // all along or just after picking cards from the Court.
    heat *= (1 + 0.3 * faceUp(g, role)) * Math.exp(-0.5 * pairRead(g, me, role));
  }

  let quiet = 1;
  for (const f of foes) {
    if (f.id === doomed?.id) {
      quiet *= 0.04;
      continue;
    }
    const fd = dossierOf(g, f.id);
    // How much more (or less) than expected this opponent has been calling.
    let habit = (fd.challenged + base * prior) / (fd.faced + prior) / base;
    let q: number;
    if (pair) {
      // Pair claims are called on their own rarity more than on anyone's habit.
      habit = Math.sqrt(habit);
      const pq = n === 2 ? PAIR_CALL[2] : n === 3 ? PAIR_CALL[3] : PAIR_CALL.more;
      q = blocking ? (f.id === blocking.actorId ? PAIR_BLOCK_CALL : 0.6 * pq) : pq * (liveCards(f).length === 1 ? 0.8 : 1);
    } else if (blocking) q = f.id === blocking.actorId ? (kill ? TUNE.killBlockCallRate : TUNE.blockCallRate) : base * 0.4;
    else q = base * (liveCards(f).length === 1 ? 0.7 : 1);
    quiet *= 1 - Math.min(0.92, q * habit * heat);
  }
  return 1 - quiet;
}

// ---------------------------------------------------------------- what things are worth

/** What losing a card costs me. */
function ownLoss(cards: number): number {
  return cards > 1 ? TUNE.card : TUNE.lastCard;
}

/** How much of a rival's setback is my gain: all of it heads-up, less in a crowd. */
function share(g: Game): number {
  const n = aliveCount(g);
  return n <= 2 ? 1 : 1 / Math.sqrt(n - 1);
}

/** How much a rival's coin gain hurts me. */
function rivalry(g: Game): number {
  return 1 / Math.max(1, aliveCount(g) - 1);
}

/** What it is worth to me that `foe` loses a card. */
function foeLoss(g: Game, foe: Player): number {
  const last = liveCards(foe).length === 1;
  if (last && aliveCount(g) === 2) return TUNE.win;
  return (last ? 13 : TUNE.card) * share(g);
}

/** How much I want `t` in particular to lose a card: the rich and the strong first. */
function killValue(g: Game, t: Player): number {
  let v = foeLoss(g, t);
  if (aliveCount(g) > 2) {
    v += Math.min(3, t.coins / 3);
    if (t.coins >= ACTIONS.coup.cost) v += 1.5;
    if (liveCards(t).length > 1) v += 0.5;
  }
  return v;
}

/** Extra worth of a gain that carries me to a price I care about. */
function reach(bot: Player, gain: number): number {
  const before = bot.coins;
  const after = bot.coins + gain;
  let v = 0;
  if (before < ACTIONS.coup.cost && after >= ACTIONS.coup.cost) v += 1.5;
  if (before < ACTIONS.assassinate.cost && after >= ACTIONS.assassinate.cost && hasRole(bot, "shade")) v += 0.8;
  return v;
}

/** Chance nobody blocks `action` (aimed at `t`, if targeted). */
function openChance(g: Game, bot: Player, action: ActionType, t?: Player): number {
  const info = ACTIONS[action];
  if (info.blockers === "none" || !info.blockedBy.length) return 1;
  if (info.blockers === "target") {
    if (!t) return 1;
    if (info.pairBlock) {
      // Only a target with two cards may claim the pair, and a bluffed one is very rare.
      if (liveCards(t).length < 2) return 1;
      let holds = 0;
      for (const r of info.blockedBy) holds = Math.max(holds, pairHoldChance(g, bot, t, r));
      return 1 - (holds * 0.98 + (1 - holds) * 0.02);
    }
    let lacks = 1;
    for (const r of info.blockedBy) lacks *= 1 - holdChance(g, bot, t, r);
    const bluffs = KILLS.includes(action) ? (liveCards(t).length === 1 ? 0.5 : 0.1) : 0.2;
    return 1 - ((1 - lacks) * 0.95 + lacks * bluffs);
  }
  let open = 1;
  for (const f of opponents(g, bot)) {
    let lacks = 1;
    for (const r of info.blockedBy) lacks *= 1 - holdChance(g, bot, f, r);
    open *= 1 - Math.min(0.95, (1 - lacks) * 0.85 + 0.04);
  }
  return open;
}

/** What an action is worth to the one taking it once it actually resolves. */
function payoff(g: Game, bot: Player, action: ActionType, t?: Player): number | null {
  switch (action) {
    case "income":
      return 1 + reach(bot, 1);
    case "foreignAid":
      return 2 + reach(bot, 2);
    case "tax":
    case "windfall": {
      const amount = TAKE_AMOUNT[action]!;
      return amount + reach(bot, amount);
    }
    case "steal":
    case "plunder": {
      const amount = Math.min(STEAL_AMOUNT[action]!, t?.coins ?? 0);
      if (!t || amount === 0) return null;
      let v = amount * (1 + rivalry(g)) + reach(bot, amount);
      // Keeps them from affording a Coup next turn.
      if (t.coins >= ACTIONS.coup.cost && t.coins - amount < ACTIONS.coup.cost) v += 2.5;
      return v;
    }
    case "assassinate":
    case "ambush":
      // The same kill as a Coup for 4 coins less.
      return t ? 0.55 * killValue(g, t) + 1.5 + (ACTIONS.coup.cost - ACTIONS[action].cost) : null;
    case "coup":
      return t ? 0.55 * killValue(g, t) + 1.5 + ACTIONS.coup.cost : null;
    case "exchange":
    case "grandExchange": {
      // Worth more the weaker the hand; four cards to choose from beat two.
      const weakness = liveCards(bot).reduce((s, c) => s + Math.max(0, 4 - KEEP_VALUE[c.role]), 0);
      return action === "exchange" ? 0.6 + 0.55 * weakness : 1.2 + 0.7 * weakness;
    }
  }
}

/** What an action is worth to take, allowing for its cost and the chance it is blocked. */
function worth(g: Game, bot: Player, action: ActionType, t?: Player): number | null {
  const v = payoff(g, bot, action, t);
  if (v === null) return null;
  return openChance(g, bot, action, t) * v - ACTIONS[action].cost;
}

/** What it costs `bot` if `act` goes through, were it holding `cards` cards. */
function harm(g: Game, bot: Player, act: Act, cards = liveCards(bot).length): number {
  if (cards <= 0) return 0;
  const mine = act.targetId === bot.id;
  switch (act.type) {
    case "assassinate":
    case "ambush":
    case "coup":
      return mine ? ownLoss(cards) : 0;
    case "steal":
    case "plunder":
      return mine ? Math.min(STEAL_AMOUNT[act.type]!, bot.coins) * (1 + rivalry(g)) : 0;
    case "tax":
    case "windfall":
      return TAKE_AMOUNT[act.type]! * rivalry(g);
    case "foreignAid":
      return 2 * rivalry(g);
    case "exchange":
    case "grandExchange":
      return rivalry(g);
    default:
      return 0;
  }
}

function reluctance(bot: Player): number {
  return TUNE.reluctance - TUNE.nerve * (bot.persona?.nerve ?? 0);
}

function doubt(bot: Player): number {
  return TUNE.doubt * (bot.persona?.doubt ?? 0);
}

/** A bot's own, slightly noisy read of a bluff chance. Certainty stays certain. */
function hunch(p: number): number {
  if (p >= 0.999) return 1;
  return sigmoid(logit(p) + TUNE.hunch * gauss());
}

// ---------------------------------------------------------------- decisions

export function chooseMove(g: Game, bot: Player): Move {
  const ph = g.phase;
  switch (ph.type) {
    case "action":
      return chooseAction(g, bot);
    case "respondAction":
      return respondToAction(g, bot, ph);
    case "respondBlock":
      return respondToBlock(g, bot, ph);
    case "challengeDefense": {
      // A pair is proven only by holding both; otherwise give up the card worth least.
      const proof = backs(bot, ph.claimedRole, ph.pair) ? bot.cards.findIndex((c) => !c.revealed && c.role === ph.claimedRole) : -1;
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(g, bot) };
    }
    case "loseInfluence":
      return { type: "reveal", cardIndex: leastValuableCard(g, bot) };
    case "exchange":
      return { type: "exchange", keep: chooseKeep(g, bot, ph.options, ph.keepCount) };
  }
  return { type: "pass" };
}

/** My turn: weigh every action against every target, bluffs included. */
function chooseAction(g: Game, bot: Player): Move {
  const options: Option[] = [];
  for (const action of availableActions(g, bot)) {
    const info = ACTIONS[action];
    for (const t of info.needsTarget ? opponents(g, bot) : [undefined]) {
      const w = worth(g, bot, action, t);
      if (w === null) continue;
      let ev = w;
      if (info.claim) {
        const doomed = t && KILLS.includes(action) && !info.blockedBy.length && liveCards(t).length === 1 ? t : undefined;
        const risk = challengeRisk(g, bot, info.claim, undefined, info.pair, doomed);
        if (backs(bot, info.claim, info.pair)) {
          // Being called on the truth costs the caller a card.
          ev = w + risk * 0.6 * TUNE.card * share(g);
        } else {
          if (risk >= 1) continue;
          // Caught: the action fails, its cost comes back, and a card is gone.
          ev = (1 - risk) * w - risk * ownLoss(liveCards(bot).length) - reluctance(bot) - (info.pair ? PAIR_RELUCTANCE : 0);
        }
      }
      options.push({ move: { type: "action", action, ...(t ? { targetId: t.id } : {}) }, ev });
    }
  }
  if (!options.length) return fallbackMove(g, bot);
  return pick(options, TUNE.actionTemp);
}

/** Someone acted: let it go, call their claim, or block (truthfully or not). */
function respondToAction(g: Game, bot: Player, ph: Extract<Phase, { type: "respondAction" }>): Move {
  const act = ph.act;
  const info = ACTIONS[act.type];
  const actor = g.players.find((p) => p.id === act.actorId)!;
  const cards = liveCards(bot).length;
  const hurt = harm(g, bot, act);
  // Losing a challenge or a bluffed block costs a card, and then the action still lands.
  const backfire = ownLoss(cards) + harm(g, bot, act, cards - 1);

  const options: Option[] = [{ move: { type: "pass" }, ev: -hurt }];

  const blocks = blockOptions(g, bot);
  if (info.claim && canChallenge(g, bot)) {
    const p = hunch(suspicion(g, bot, actor, info.claim, trustIn(g, act), info.pair));
    if (p >= 1) return { type: "challenge" };
    // On my last card against a kill I cannot block, losing the challenge costs no more than
    // letting it land: nothing to lose by calling.
    const doomed = act.targetId === bot.id && KILLS.includes(act.type) && cards === 1 && !blocks.length;
    options.push({ move: { type: "challenge" }, ev: p * foeLoss(g, actor) - (1 - p) * backfire * (doomed ? 1 : TUNE.caution) + doubt(bot) });
  }

  const pairBlock = !!info.pairBlock;
  for (const role of blocks) {
    const risk = challengeRisk(g, bot, role, act, pairBlock);
    if (backs(bot, role, pairBlock)) {
      options.push({ move: { type: "block", role }, ev: risk * 0.5 * foeLoss(g, actor) });
    } else if (risk < 1) {
      // A bluffed Bulwark risks both cards at once: it is very rarely worth it.
      const ev = -risk * backfire * TUNE.caution - 0.5 * reluctance(bot) - (pairBlock ? 3 * PAIR_RELUCTANCE : 0);
      options.push({ move: { type: "block", role }, ev });
    }
  }
  return pick(options, TUNE.responseTemp);
}

/** Someone blocked: accept it or call the blocker's claim. */
function respondToBlock(g: Game, bot: Player, ph: Extract<Phase, { type: "respondBlock" }>): Move {
  const act = ph.act;
  const blocker = g.players.find((p) => p.id === ph.block.blockerId)!;
  const p = hunch(suspicion(g, bot, blocker, ph.block.role, trustInBlock(g, act, blocker), ph.block.pair));
  if (p >= 1) return { type: "challenge" };

  let win = foeLoss(g, blocker);
  if (act.type === "coup") {
    // A caught Bulwark costs the blocker a card for the lie, then the Coup takes the other.
    win += aliveCount(g) === 2 ? TUNE.win : 13 * share(g);
  } else if (act.actorId === bot.id) {
    // My action goes ahead after all.
    const target = g.players.find((x) => x.id === act.targetId);
    win += Math.max(0, payoff(g, bot, act.type, target) ?? 0) * (KILLS.includes(act.type) ? 0.5 : 1);
  }
  const ev = p * win - (1 - p) * ownLoss(liveCards(bot).length) * TUNE.caution + doubt(bot);
  return pick(
    [
      { move: { type: "pass" }, ev: 0 },
      { move: { type: "challenge" }, ev },
    ],
    TUNE.responseTemp,
  );
}

// ---------------------------------------------------------------- which card to keep

function keepValue(g: Game, bot: Player, role: Role): number {
  let v = KEEP_VALUE[role];
  // Keeping the card I have been claiming keeps my story true.
  if ((dossierOf(g, bot.id).stood[role] ?? 0) > 0) v += 0.6;
  return v + Math.random() * 0.5;
}

/**
 * Which `count` of `options` to keep after an exchange: the best characters, preferring
 * different ones so there is more to claim, unless two of a kind are worth keeping as a pair.
 */
function chooseKeep(g: Game, bot: Player, options: Role[], count: number): number[] {
  const v = options.map((r) => keepValue(g, bot, r));
  if (count !== 2) {
    const ranked = options.map((role, i) => ({ role, i, v: v[i] })).sort((a, b) => b.v - a.v);
    const keep: number[] = [];
    const seen = new Set<Role>();
    for (const c of ranked) if (keep.length < count && !seen.has(c.role)) (keep.push(c.i), seen.add(c.role));
    for (const c of ranked) if (keep.length < count && !keep.includes(c.i)) keep.push(c.i);
    return keep;
  }
  let best: number[] = [0, 1];
  let bestV = -Infinity;
  for (let i = 0; i < options.length; i++)
    for (let j = i + 1; j < options.length; j++) {
      const same = options[i] === options[j];
      // Two of a kind is worth its pair power, less what a second distinct character offers.
      const total = v[i] + v[j] + (same ? PAIR_KEEP[options[i]] - 2.5 : 0);
      if (total > bestV) (bestV = total), (best = [i, j]);
    }
  return best;
}

function leastValuableCard(g: Game, p: Player): number {
  let best = -1;
  let bestValue = Infinity;
  p.cards.forEach((c, i) => {
    if (c.revealed) return;
    const v = keepValue(g, p, c.role);
    if (v < bestValue) (best = i), (bestValue = v);
  });
  return best;
}
