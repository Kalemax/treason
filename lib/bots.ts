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
import { ACTIONS, COPIES_PER_ROLE, MUST_COUP_AT, type ActionType, type Role } from "./roles";
import { blockersOf, blockScope, costOf, courtRoles, courtSize } from "./rules";
import { refundIfBlocked, takesSpoils } from "./variants/shade";
import {
  applyMove,
  availableActions,
  blockOptions,
  canChallenge,
  isAlive,
  isPoisoned,
  validTargets,
  type Act,
  type Game,
  type Move,
  type Note,
  type Phase,
  type Player,
} from "./engine";
import { dossierOf } from "./dossier";
import { BOUNTY_BOTS, bountyFor } from "./variants/bounty";
import { SEALED_COUP_COST, UNSEALED_COUP_COST, sealsOf } from "./variants/coups";
import { plays } from "./variant";
import { STEAL_AMOUNT, TAKE_AMOUNT, pairBlockOf } from "./variants/twins";
import {
  PAIR_BLOCK_CALL,
  PAIR_CALL,
  PAIR_RELUCTANCE,
  backs,
  bulwarkTrust,
  chooseKeepPair,
  pairBlockOpenChance,
  pairRead,
  pairSuspicion,
  pairTrust,
} from "./variants/twinsBots";

export { backs, pairProbability } from "./variants/twinsBots";
import { ANTIDOTE_PRICE, collectAmount, isRivalCourt, RANSOM_PRICE, waylayAmount } from "./variants/rivalCourt";

/**
 * How long bots wait before acting, by what they are about to do, so the people at the table can
 * read each step before the next one lands. A claim gets the longest pause: it is the moment a
 * person may want to challenge or block, and the herald needs time to announce it.
 */
export const BOT_DELAY_MS: Partial<Record<Phase["type"], number>> = {
  lobby: 0,
  action: 2600,
  respondAction: 3000,
  respondBlock: 3000,
  challengeDefense: 2400,
  loseInfluence: 2200,
  exchange: 2200,
  antidote: 2200,
  masquerade: 2200,
  ended: 0,
};
/** Up to this much is added at random, so bots don't move like clockwork. */
export const BOT_JITTER_MS = 600;

/** When bots waiting in the current phase should act, counted from `now`. */
export function botDelay(g: Game): number {
  return (BOT_DELAY_MS[g.phase.type] ?? 2500) + Math.floor(Math.random() * BOT_JITTER_MS);
}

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
  reluctance: -0.7,
  /** How far temperament moves bluffing and challenging, in coins. */
  nerve: 0.9,
  doubt: 0.9,
  /** Chance one opponent calls a fresh claim, by player count, before anything is known of them. */
  callRate: { 2: 0.12, 3: 0.06, more: 0.04 },
  /** Chance the player being blocked calls the block; higher when the block saves a card. */
  blockCallRate: 0.25,
  killBlockCallRate: 0.34,
  /** The same, when the action's cost comes back if the block stands (Sharper Shade): less reason to call. */
  refundedKillBlockCallRate: 0.27,
  /** How many observed claims the assumed call rate is worth. */
  callRatePrior: 8,
  /**
   * Appetite for catching a liar beyond what it is strictly worth, in coins. In a crowd the cold
   * sum says "let someone else call it", and a table where nobody ever does is no fun to bluff at.
   */
  zeal: 0.6,
  /** How far every claim is believed less than the trust tables say (log-odds). */
  distrust: 0.4,
  /**
   * Sealed Coups: what an unbroken Coup seal is worth keeping, as a share of the coins it saves
   * on a later Coup (10 instead of 7). Spending it on a target that doesn't matter much wastes it.
   */
  sealKeep: 0.6,
};

/** How much a bot wants to keep each character (higher = keep). */
const KEEP_VALUE: Record<Role, number> = {
  magnate: 5,
  shade: 4,
  corsair: 3,
  warden: 3,
  envoy: 2,
  // The Rival Court
  usurer: 4,
  poisoner: 4,
  castellan: 3.5,
  brigand: 3,
  changeling: 2,
};

/**
 * How much more often each claim is the truth than a bluff, as log-odds, before any read of the
 * player. Cheap, popular bluffs sit low; costly ones sit high.
 */
const ACTION_TRUST: Partial<Record<ActionType, number>> = {
  tax: 1.6,
  assassinate: 2.0,
  steal: 1.8,
  exchange: 1.8,
  // The Rival Court
  collect: 1.6,
  poison: 1.9,
  waylay: 1.8,
  masquerade: 1.8,
  masqueradeCourt: 1.8,
};
/** Keyed by the action blocked; a "block" of a Coup is the Castellan's Ransom (The Rival Court). */
const BLOCK_TRUST: Partial<Record<ActionType, number>> = {
  foreignAid: 1.4,
  steal: 1.1,
  assassinate: 1.3,
  waylay: 1.1,
  poison: 1.3,
  coup: 1.3,
};
const DESPERATE_TRUST = 0.2;

/** How far the claim behind `act` can be taken at face value (log-odds). */
export function trustIn(g: Game, act: Act): number {
  // Twins: a pair claim is judged on its own odds (lib/variants/twinsBots.ts).
  if (ACTIONS[act.type].pair) return pairTrust(g, act.type);
  return (ACTION_TRUST[act.type] ?? 1) + (bountyFor(g) ? BOUNTY_BOTS.actionTrust : 0) - TUNE.distrust * crowd(g);
}

/** How far a block of `act` by `blocker` can be taken at face value (log-odds). */
export function trustInBlock(g: Game, act: Act, blocker: Player): number {
  if (pairBlockOf(g, act.type)) return bulwarkTrust(g);
  // A block that is the blocker's only way to stay in the game proves very little.
  if (kills(g, act) && liveCards(blocker).length === 1) return DESPERATE_TRUST - TUNE.distrust * crowd(g);
  return (BLOCK_TRUST[act.type] ?? 1) + (bountyFor(g) ? BOUNTY_BOTS.blockTrust : 0) - TUNE.distrust * crowd(g);
}

/**
 * How much of `zeal` and `distrust` applies: all of it at a crowded table, where everyone leaves
 * the calling to someone else, little heads-up, where calls already come thick and fast.
 */
function crowd(g: Game): number {
  return g.players.filter(isAlive).length > 2 ? 1 : 0.25;
}

/** Actions that cost the target a card. */
const KILLS: ActionType[] = ["assassinate", "coup", "ambush"];

/** Will `act` cost its target a card? A Poison does when the target cannot pay for the antidote. */
function kills(g: Game, act: Act): boolean {
  if (KILLS.includes(act.type)) return true;
  if (act.type !== "poison") return false;
  const t = g.players.find((p) => p.id === act.targetId);
  return !!t && t.coins < ANTIDOTE_PRICE;
}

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
    case "masquerade":
      return bot(ph.act.actorId);
    case "antidote":
      return bot(ph.playerId);
    default:
      return [];
  }
}

/** Call before every save so pollers know when to wake the bots. */
export function scheduleBots(g: Game, now = Date.now()): void {
  g.botDueAt = pendingBots(g).length ? now + botDelay(g) : null;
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
  if (ph.type === "antidote") return { type: "antidote", pay: bot.coins >= ANTIDOTE_PRICE };
  if (ph.type === "masquerade") return { type: "give", cardIndex: bot.cards.findIndex((c) => !c.revealed) };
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
export function lieProbability(g: Game, bot: Player, claimant: Player, role: Role | Role[]): number {
  const court = courtRoles(g);
  const roles = (Array.isArray(role) ? role : [role]).filter((r) => court.includes(r));
  if (!roles.length) return 1;
  const known: Role[] = [...liveCards(bot).map((c) => c.role)];
  for (const p of g.players) for (const c of p.cards) if (c.revealed) known.push(c.role);
  let k = liveCards(claimant).length;
  // The Rival Court: cards the bot privately knows (it handed them over in a Masquerade) count as seen.
  for (const n of privateNotes(g, bot)) {
    if (n.subject === claimant.id) {
      if (roles.includes(n.role)) return 0;
      k -= 1;
    }
    known.push(n.role);
  }
  const unknownTotal = courtSize(g) - known.length;
  // A claim of "any of these" is a lie only if the claimant holds none of them.
  const unknownOfRole = roles.reduce((n, r) => n + COPIES_PER_ROLE - known.filter((k) => k === r).length, 0);
  if (unknownOfRole <= 0) return 1;
  let pNone = 1;
  for (let i = 0; i < k; i++) pNone *= (unknownTotal - unknownOfRole - i) / (unknownTotal - i);
  return Math.max(0, pNone);
}

/**
 * The Rival Court: what `bot` privately knows about other players' face-down cards (the cards it
 * handed over in a Masquerade, or that were taken from it), still where it left them. Server-side
 * only; the view sends each player nothing but their own.
 */
export function privateNotes(g: Game, bot: Player): Note[] {
  return (g.notes ?? []).filter((n) => {
    if (n.viewer !== bot.id || n.subject === bot.id) return false;
    const c = g.players.find((p) => p.id === n.subject)?.cards[n.cardIndex];
    return !!c && !c.revealed;
  });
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
export function suspicion(g: Game, viewer: Player, claimant: Player, roles: Role | Role[], trust: number, pair = false): number {
  // Twins: a claim of two is a different question.
  if (pair) return Math.min(...(Array.isArray(roles) ? roles : [roles]).map((r) => pairSuspicion(g, viewer, claimant, r, trust)));
  const prior = 1 - lieProbability(g, viewer, claimant, roles);
  if (prior <= 0) return 1;
  const d = dossierOf(g, claimant.id);
  // For a claim of any of several characters, the likeliest of them speaks for the claim.
  const list = Array.isArray(roles) ? roles : [roles];
  const role = list.reduce((a, b) => ((d.lean[b] ?? 0) > (d.lean[a] ?? 0) ? b : a));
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

function faceUp(g: Game, role: Role): number {
  let n = 0;
  for (const p of g.players) for (const c of p.cards) if (c.revealed && c.role === role) n++;
  return n;
}

/**
 * Chance that somebody challenges if `me` claims `role` now, judged from what the table can see
 * and how each opponent has behaved. For a block, `blocking` is the action being blocked: the
 * player behind it has far more reason to call than anyone else. `pair` is a claim of two
 * (Twins); `doomed` is the victim of an unblockable kill on their last card, who has nothing to
 * lose by calling and nearly always will.
 */
export function challengeRisk(g: Game, me: Player, role: Role, blocking?: Act, pair = false, doomed?: Player): number {
  if (faceUp(g, role) >= COPIES_PER_ROLE - (pair ? 1 : 0)) return 1;
  const foes = opponents(g, me);
  const n = foes.length + 1;
  const rates = bountyFor(g) ? BOUNTY_BOTS : TUNE;
  const base = n === 2 ? rates.callRate[2] : n === 3 ? rates.callRate[3] : rates.callRate.more;
  const prior = TUNE.callRatePrior;
  const d = dossierOf(g, me.id);

  // How the claim looks from across the table.
  let heat = 1 + 0.7 * faceUp(g, role);
  const lean = d.lean[role] ?? 0;
  if (lean < -1) heat *= 3;
  else if (lean > 0.5) heat *= 0.65;
  if (!d.stood[role] && storyRoles(g, me).length >= liveCards(me).length) heat *= 1.4;
  heat *= (1 + 0.2 * d.caught) / (1 + 0.2 * d.proven);

  const kill = !!blocking && kills(g, blocking);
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
    } else if (blocking) q = f.id === blocking.actorId ? actorBlockCallRate(g, blocking.type) : base * 0.4;
    else q = base * (liveCards(f).length === 1 ? 0.7 : 1);
    quiet *= 1 - Math.min(0.92, q * habit * heat);
  }
  return 1 - quiet;
}

/** How readily the player behind `action` calls a block of it. */
function actorBlockCallRate(g: Game, action: ActionType): number {
  if (!KILLS.includes(action)) return (bountyFor(g) ? BOUNTY_BOTS : TUNE).blockCallRate;
  return refundIfBlocked(g, action) ? TUNE.refundedKillBlockCallRate : TUNE.killBlockCallRate;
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

/**
 * Bounty games: what it is worth to `challenger` to catch `liar` bluffing, in coins, beyond the
 * card: the bounty in hand, and what it takes out of the liar's purse (after `refund`, a cost that
 * comes back to them first). A liar who is about to be exiled loses those coins anyway.
 */
function bountyGain(g: Game, challenger: Player, liar: Player, refund = 0): number {
  const bounty = bountyFor(g);
  if (bounty <= 0) return 0;
  const exiled = liveCards(liar).length <= 1;
  const taken = exiled ? 0 : Math.min(bounty, liar.coins + refund);
  return bounty + reach(g, challenger, bounty) + taken * rivalry(g);
}

/** Bounty games: what being caught in a bluff costs `bot` on top of the card. */
function bountyLoss(g: Game, bot: Player): number {
  const bounty = bountyFor(g);
  if (bounty <= 0 || liveCards(bot).length <= 1) return 0;
  return Math.min(bounty, bot.coins) + bounty * rivalry(g);
}

/** How much I want `t` in particular to lose a card: the rich and the strong first. */
function killValue(g: Game, t: Player): number {
  let v = foeLoss(g, t);
  if (aliveCount(g) > 2) {
    v += Math.min(3, t.coins / 3);
    // Can launch a Coup next turn (at their price: 7 with a seal, 10 without, in Sealed Coups).
    if (t.coins >= costOf(g, "coup", t)) v += 1.5;
    if (liveCards(t).length > 1) v += 0.5;
  }
  return v;
}

/** The paid kill of the Blade seat in this game: Assassinate, or the Rival Court's Poison. */
function bladeAction(g: Game): ActionType {
  return courtRoles(g).includes("poisoner") ? "poison" : "assassinate";
}

/** Extra worth of a gain that carries me to a price I care about. */
function reach(g: Game, bot: Player, gain: number): number {
  const before = bot.coins;
  const after = bot.coins + gain;
  const coup = costOf(g, "coup", bot);
  let v = 0;
  if (before < coup && after >= coup) v += 1.5;
  const blade = bladeAction(g);
  const price = ACTIONS[blade].cost;
  if (before < price && after >= price && hasRole(bot, ACTIONS[blade].claim!)) v += 0.8;
  return v;
}

/** Chances that `t` blocks `action` aimed at them with the card, and without it. */
function targetBlock(g: Game, bot: Player, action: ActionType, t: Player): { honest: number; bluff: number } {
  let lacks = 1;
  for (const r of blockersOf(g, action)) lacks *= 1 - holdChance(g, bot, t, r);
  const bluffs = kills(g, { type: action, actorId: bot.id, targetId: t.id }) ? (liveCards(t).length === 1 ? 0.5 : 0.1) : 0.2;
  return { honest: (1 - lacks) * 0.95, bluff: lacks * bluffs };
}

/** Chance nobody blocks `action` (aimed at `t`, if targeted). */
function openChance(g: Game, bot: Player, action: ActionType, t?: Player): number {
  // The Rival Court: a Coup can be ransomed by a target who can pay.
  const scope = action === "coup" && t && ransomable(g, t) ? "target" : blockScope(g, action);
  const blockedBy = blockersOf(g, action);
  if (scope === "none" || !blockedBy.length) return 1;
  if (scope === "target") {
    if (!t) return 1;
    if (pairBlockOf(g, action)) return pairBlockOpenChance(g, bot, t, blockedBy);
    const { honest, bluff } = targetBlock(g, bot, action, t);
    return 1 - (honest + bluff);
  }
  let open = 1;
  for (const f of opponents(g, bot)) {
    let lacks = 1;
    for (const r of blockedBy) lacks *= 1 - holdChance(g, bot, f, r);
    open *= 1 - Math.min(0.95, (1 - lacks) * 0.85 + 0.04);
  }
  return open;
}

/** The Rival Court: a Coup would be ransomed if `t` can pay and holds (or claims) a Castellan. */
function ransomable(g: Game, t: Player): boolean {
  return isRivalCourt(g) && courtRoles(g).includes("castellan") && t.coins >= RANSOM_PRICE;
}

/** The Rival Court: worth of taking `amount` from `t`: mine to keep, theirs lost, and any Coup or Ransom it spoils. */
function theft(g: Game, bot: Player, t: Player, amount: number): number {
  let v = amount * (1 + rivalry(g)) + reach(g, bot, amount);
  // Keeps them from affording a Coup next turn.
  if (t.coins >= ACTIONS.coup.cost && t.coins - amount < ACTIONS.coup.cost) v += 2.5;
  // Leaves them unable to ransom the Coup I am saving for.
  if (ransomable(g, t) && t.coins - amount < RANSOM_PRICE && bot.coins + amount >= ACTIONS.coup.cost - 3) v += 1.5;
  return v;
}

/** The Rival Court: average keep value of a card I cannot see, by card counting. */
function unseenKeep(g: Game, bot: Player): number {
  const court = courtRoles(g);
  const left: Partial<Record<Role, number>> = {};
  for (const r of court) left[r] = COPIES_PER_ROLE;
  for (const c of liveCards(bot)) left[c.role] = (left[c.role] ?? 0) - 1;
  for (const p of g.players) for (const c of p.cards) if (c.revealed) left[c.role] = (left[c.role] ?? 0) - 1;
  let n = 0;
  let sum = 0;
  for (const r of court) {
    const k = Math.max(0, left[r] ?? 0);
    n += k;
    sum += k * KEEP_VALUE[r];
  }
  return n ? sum / n : 3;
}

function lostCards(g: Game): number {
  return g.players.reduce((n, p) => n + p.cards.filter((c) => c.revealed).length, 0);
}

/** What an action is worth to the one taking it once it actually resolves. */
function payoff(g: Game, bot: Player, action: ActionType, t?: Player): number | null {
  switch (action) {
    case "income":
      return 1 + reach(g, bot, 1);
    case "foreignAid":
      return 2 + reach(g, bot, 2);
    case "tax":
      return 3 + reach(g, bot, 3);
    case "windfall":
      return TAKE_AMOUNT.windfall! + reach(g, bot, TAKE_AMOUNT.windfall!);
    case "steal":
    case "plunder": {
      const amount = Math.min(STEAL_AMOUNT[action]!, t?.coins ?? 0);
      if (!t || amount === 0) return null;
      if (isRivalCourt(g)) return theft(g, bot, t, amount);
      let v = amount * (1 + rivalry(g)) + reach(g, bot, amount);
      // Keeps them from affording a Coup next turn, at whatever a Coup costs them.
      const coup = costOf(g, "coup", t);
      if (t.coins >= coup && t.coins - amount < coup) v += 2.5;
      return v;
    }
    case "assassinate":
      // The same kill as a Coup for less (plus their purse if it is their last card, with Spoils).
      return t ? 0.55 * killValue(g, t) + 1.5 + (costOf(g, "coup", bot) - ACTIONS.assassinate.cost) + spoils(g, bot, action, t) : null;
    case "ambush":
      // The same kill as a Coup, for less.
      return t ? 0.55 * killValue(g, t) + 1.5 + (costOf(g, "coup", bot) - ACTIONS[action].cost) : null;
    case "coup":
      return t ? 0.55 * killValue(g, t) + 1.5 + costOf(g, "coup", bot) - sealSpend(g, bot, t) : null;
    case "exchange": {
      // Worth more the weaker the hand.
      const weakness = liveCards(bot).reduce((s, c) => s + Math.max(0, 4 - KEEP_VALUE[c.role]), 0);
      return 0.6 + 0.55 * weakness;
    }
    case "grandExchange": {
      // Four cards to choose from beat two.
      const weakness = liveCards(bot).reduce((s, c) => s + Math.max(0, 4 - KEEP_VALUE[c.role]), 0);
      return 1.2 + 0.7 * weakness;
    }
    // ---- The Rival Court ----
    case "collect": {
      const amount = collectAmount(lostCards(g));
      return amount + reach(g, bot, amount);
    }
    case "waylay": {
      const amount = waylayAmount(t?.coins ?? 0);
      if (!t || amount === 0) return null;
      return theft(g, bot, t, amount);
    }
    case "poison": {
      if (!t || isPoisoned(g, t.id)) return null;
      // A purse that can pay the antidote is drained; one that cannot loses a card. Either way it
      // lands a full turn later, by which time the target may be gone.
      if (t.coins >= ANTIDOTE_PRICE) {
        let v = ANTIDOTE_PRICE * rivalry(g) + 0.5;
        if (t.coins >= ACTIONS.coup.cost && t.coins - ANTIDOTE_PRICE < ACTIONS.coup.cost) v += 2.5;
        if (ransomable(g, t) && t.coins - ANTIDOTE_PRICE < RANSOM_PRICE) v += 1;
        return v;
      }
      return 0.8 * (0.55 * killValue(g, t) + 1.5 + (ACTIONS.coup.cost - ACTIONS.poison.cost));
    }
    case "masquerade": {
      if (!t) return null;
      // Give my weakest card for one of theirs: a better card on average, plus what I learn of
      // their hand and the story of theirs I spoil. They learn one of mine in return.
      const gives = KEEP_VALUE[bot.cards[leastValuableCard(g, bot)]?.role ?? "envoy"];
      const known = privateNotes(g, bot).filter((n) => n.subject === t.id);
      const k = liveCards(t).length;
      const expect = (known.reduce((s, n) => s + KEEP_VALUE[n.role], 0) + (k - known.length) * unseenKeep(g, bot)) / Math.max(1, k);
      const story = storyRoles(g, t).length ? 0.6 * share(g) : 0;
      return 0.3 + 0.7 * Math.max(-1, expect - gives) + 0.5 + story;
    }
    case "masqueradeCourt": {
      // Give my weakest card to the Court for one drawn blind: worth it when my hand is poor, and
      // the way out of a hand that cannot do anything (no Exchange when the Changeling holds the Whisper).
      const gives = KEEP_VALUE[bot.cards[leastValuableCard(g, bot)]?.role ?? "envoy"];
      const gain = unseenKeep(g, bot) - gives;
      const stuck = liveCards(bot).every((c) => c.role === "changeling" || KEEP_VALUE[c.role] <= 3) ? 0.6 : 0;
      return 0.3 + 0.9 * Math.max(-1, gain) + stuck;
    }
  }
}

/** What I gain from the target's purse if `action` exiles them (Sharper Shade with Spoils). */
function spoils(g: Game, bot: Player, action: ActionType, t: Player): number {
  if (!takesSpoils(g, action) || liveCards(t).length !== 1 || t.coins <= 0) return 0;
  return t.coins + reach(g, bot, t.coins);
}

/**
 * For an action refunded when blocked (Sharper Shade): how often I expect to call the target's
 * block (as seen in `npm run sim`). A block on their last card almost always; otherwise, with my
 * cost safe, rarely.
 */
const BREAK_BLUFF = { lastCard: 0.9, more: 0.15 };
/** ...what a blocked turn costs me all the same (a turn not spent on Income). */
const BLOCKED_TURN = 1;
/** ...and how much a Coup I can still make next turn is worth, against making it now. */
const COUP_LATER = 0.6;

/** What an action is worth to take, allowing for its cost and the chance it is blocked. */
function worth(g: Game, bot: Player, action: ActionType, t?: Player): number | null {
  const v = payoff(g, bot, action, t);
  if (v === null) return null;
  const open = openChance(g, bot, action, t);
  const cost = costOf(g, action, bot);
  // The Rival Court: a ransomed Coup still costs its target the Ransom.
  const turnedAway = action === "coup" && t && ransomable(g, t) ? RANSOM_PRICE * rivalry(g) : 0;
  if (!refundIfBlocked(g, action)) return open * v + (1 - open) * turnedAway - cost;
  // Refunded when blocked: the cost is only paid when it lands. A block is sometimes a bluff I
  // can break; a block that stands loses me the turn, but if I can Coup anyway the kill is only
  // put off.
  let lands = open;
  let fallback = -BLOCKED_TURN;
  let calledTruth = 0;
  if (t && ACTIONS[action].blockers === "target") {
    const { honest, bluff } = targetBlock(g, bot, action, t);
    const call = liveCards(t).length === 1 ? BREAK_BLUFF.lastCard : BREAK_BLUFF.more;
    lands += bluff * call;
    // Calling a block that turns out true costs me a card.
    calledTruth = honest * call * ownLoss(liveCards(bot).length);
    if (KILLS.includes(action) && bot.coins >= costOf(g, "coup", bot))
      fallback += COUP_LATER * (payoff(g, bot, "coup", t)! - costOf(g, "coup", bot));
  }
  return lands * (v - cost) + (1 - lands) * fallback - calledTruth;
}

/**
 * Sealed Coups: what breaking my seal on a Coup against `t` gives up: the 3 coins the next Coup
 * will cost extra, discounted because there may be no next Coup. Nothing if this Coup wins the
 * game, or where there are no seals.
 */
function sealSpend(g: Game, bot: Player, t: Player): number {
  if (sealsOf(bot) <= 0) return 0;
  if (foeLoss(g, t) >= TUNE.win) return 0;
  const full = TUNE.sealKeep * (UNSEALED_COUP_COST - SEALED_COUP_COST);
  // Stopping a rival who can strike back next turn is what the seal is for.
  return t.coins >= costOf(g, "coup", t) || t.coins >= SEALED_COUP_COST ? full / 2 : full;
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
    // ---- The Rival Court ----
    case "waylay":
      return mine ? waylayAmount(bot.coins) * (1 + rivalry(g)) : 0;
    case "poison":
      // Paying the antidote if I can afford it, a card if not.
      if (!mine) return 0;
      return bot.coins >= ANTIDOTE_PRICE ? Math.min(ANTIDOTE_PRICE + 0.5, ownLoss(cards)) : ownLoss(cards);
    case "masquerade":
      return mine ? 1.2 : 0.3 * rivalry(g);
    case "masqueradeCourt":
      return 0.5 * rivalry(g);
    case "collect":
      return collectAmount(lostCards(g)) * rivalry(g);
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
      const roles = ph.anyOf ?? [ph.claimedRole];
      // A pair (Twins) is proven only by holding both; otherwise give up the card worth least.
      const proof = ph.pair && !roles.some((r) => backs(bot, r, true)) ? -1 : bot.cards.findIndex((c) => !c.revealed && roles.includes(c.role));
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(g, bot) };
    }
    case "loseInfluence":
      return { type: "reveal", cardIndex: leastValuableCard(g, bot) };
    case "antidote":
      return chooseAntidote(g, bot);
    case "masquerade":
      // Hand over the card I would miss least.
      return { type: "give", cardIndex: leastValuableCard(g, bot) };
    case "exchange": {
      // Twins: two of a kind may be worth keeping as a pair.
      if (plays(g, "twins") && ph.keepCount === 2) return { type: "exchange", keep: chooseKeepPair(ph.options, (r) => keepValue(g, bot, r)) };
      const ranked = ph.options
        .map((role, i) => ({ role, i, v: keepValue(g, bot, role) }))
        .sort((a, b) => b.v - a.v);
      // Prefer different characters so the bot has more options.
      const keep: number[] = [];
      const seen = new Set<Role>();
      for (const c of ranked) if (keep.length < ph.keepCount && !seen.has(c.role)) (keep.push(c.i), seen.add(c.role));
      for (const c of ranked) if (keep.length < ph.keepCount && !keep.includes(c.i)) keep.push(c.i);
      return { type: "exchange", keep };
    }
  }
  return { type: "pass" };
}

/**
 * The Rival Court. Poisoned at the start of my turn: pay for the antidote unless the coins are
 * worth more to me than the card, which is almost never.
 */
function chooseAntidote(g: Game, bot: Player): Move {
  if (bot.coins < ANTIDOTE_PRICE) return { type: "antidote", pay: false };
  let cost = ANTIDOTE_PRICE;
  // Paying would put a Coup I can almost afford out of reach.
  if (bot.coins >= ACTIONS.coup.cost && bot.coins - ANTIDOTE_PRICE < ACTIONS.coup.cost) cost += 2;
  // Paying would leave me unable to ransom a Coup that someone can already afford.
  const threat = opponents(g, bot).some((f) => f.coins >= ACTIONS.coup.cost);
  if (ransomable(g, bot) && bot.coins - ANTIDOTE_PRICE < RANSOM_PRICE && threat && hasRole(bot, "castellan")) cost += 3;
  const lose = ownLoss(liveCards(bot).length);
  return pick(
    [
      { move: { type: "antidote", pay: true }, ev: -cost },
      { move: { type: "antidote", pay: false }, ev: -lose },
    ],
    TUNE.responseTemp,
  );
}

/** My turn: weigh every action against every target, bluffs included. */
function chooseAction(g: Game, bot: Player): Move {
  const options: Option[] = [];
  for (const action of availableActions(g, bot)) {
    const info = ACTIONS[action];
    for (const t of info.needsTarget ? validTargets(g, bot, action) : [undefined]) {
      const w = worth(g, bot, action, t);
      if (w === null) continue;
      let ev = w;
      if (info.claim) {
        // The victim of an unblockable kill on their last card will nearly always call it.
        const doomed = t && KILLS.includes(action) && !blockersOf(g, action).length && liveCards(t).length === 1 ? t : undefined;
        const risk = challengeRisk(g, bot, info.claim, undefined, info.pair, doomed);
        if (backs(bot, info.claim, info.pair)) {
          // Being called on the truth costs the caller a card.
          ev = w + risk * 0.6 * TUNE.card * share(g);
        } else {
          if (risk >= 1) continue;
          // Caught: the action fails, its cost comes back, and a card is gone (and the bounty paid).
          ev = (1 - risk) * w - risk * (ownLoss(liveCards(bot).length) + bountyLoss(g, bot)) - reluctance(bot) - (info.pair ? PAIR_RELUCTANCE : 0);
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
  const blockers = blockOptions(g, bot);

  if (info.claim && canChallenge(g, bot)) {
    const p = hunch(suspicion(g, bot, actor, info.claim, trustIn(g, act), info.pair));
    if (p >= 1) return { type: "challenge" };
    // On my last card against a kill I cannot block, losing the challenge costs no more than
    // letting it land: nothing to lose by calling.
    const doomed = act.targetId === bot.id && KILLS.includes(act.type) && cards === 1 && !blockers.length;
    const win = foeLoss(g, actor) + bountyGain(g, bot, actor, info.cost);
    options.push({ move: { type: "challenge" }, ev: p * win - (1 - p) * backfire * (doomed ? 1 : TUNE.caution) + doubt(bot) + TUNE.zeal * crowd(g) });
  }

  // One block claims every character that could make it; show the one held, or the safest lie.
  // Bulwark (Twins) claims two of them.
  if (blockers.length) {
    const pairBlock = !!pairBlockOf(g, act.type);
    const held = blockers.find((r) => backs(bot, r, pairBlock));
    const risk = Math.min(...blockers.map((r) => challengeRisk(g, bot, r, act, pairBlock)));
    // The Rival Court: a Ransom is paid when it stands, true or not; other blocks are free.
    const price = act.type === "coup" && isRivalCourt(g) ? RANSOM_PRICE : 0;
    if (held) {
      options.push({ move: { type: "block", role: held }, ev: risk * 0.5 * foeLoss(g, actor) - price });
    } else if (risk < 1) {
      const caught = backfire + bountyLoss(g, bot);
      // A bluffed Bulwark risks both cards at once: it is very rarely worth it.
      const ev = -(1 - risk) * price - risk * caught * TUNE.caution - 0.5 * reluctance(bot) - (pairBlock ? 3 * PAIR_RELUCTANCE : 0);
      options.push({ move: { type: "block", role: blockers[0] }, ev });
    }
  }
  return pick(options, TUNE.responseTemp);
}

/** Someone blocked: accept it or call the blocker's claim. */
function respondToBlock(g: Game, bot: Player, ph: Extract<Phase, { type: "respondBlock" }>): Move {
  const act = ph.act;
  const blocker = g.players.find((p) => p.id === ph.block.blockerId)!;
  const p = hunch(suspicion(g, bot, blocker, ph.block.anyOf ?? ph.block.role, trustInBlock(g, act, blocker), ph.block.pair));
  if (p >= 1) return { type: "challenge" };

  let win = foeLoss(g, blocker) + bountyGain(g, bot, blocker);
  if (ph.block.pair && act.type === "coup") {
    // A caught Bulwark costs the blocker a card for the lie, then the Coup takes the other.
    win += aliveCount(g) === 2 ? TUNE.win : 13 * share(g);
  } else if (act.actorId === bot.id) {
    // My action goes ahead after all (against a purse any bounty has already been taken from).
    let target = g.players.find((x) => x.id === act.targetId);
    if (target?.id === blocker.id && bountyFor(g)) target = { ...target, coins: Math.max(0, target.coins - bountyFor(g)) };
    win += Math.max(0, payoff(g, bot, act.type, target) ?? 0) * (kills(g, act) ? 0.5 : 1);
    // If the block stands I get the cost back; if I break it, the cost stays spent.
    if (refundIfBlocked(g, act.type)) win -= costOf(g, act.type, bot);
  }
  let ev = p * win - (1 - p) * ownLoss(liveCards(bot).length) * TUNE.caution + doubt(bot) + TUNE.zeal * crowd(g);
  // The Rival Court: a Castellan who keeps ransoming my Coups can only be beaten by calling it.
  if (act.type === "coup" && act.actorId === bot.id) ev += 0.6 * Math.max(0, (dossierOf(g, blocker.id).stood.castellan ?? 0) - 1);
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
