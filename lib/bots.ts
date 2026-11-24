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
import { ACTIONS, ALL_ROLES, CHALLENGE_BOUNTY, COPIES_PER_ROLE, MUST_COUP_AT, type ActionType, type Role } from "./roles";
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
  /**
   * Chance one opponent calls a fresh claim, by player count, before anything is known of them.
   * These three call rates, ACTION_TRUST and BLOCK_TRUST were re-measured for the bounty (tables
   * call more; bots bluff blocks less), so the sim's calibration lines stay near the diagonal.
   */
  callRate: { 2: 0.15, 3: 0.09, more: 0.05 },
  /** Chance the player being blocked calls the block; higher when the block saves a card. */
  blockCallRate: 0.24,
  killBlockCallRate: 0.34,
  /** How many observed claims the assumed call rate is worth. */
  callRatePrior: 8,
};

/** How much a bot wants to keep each character (higher = keep). */
const KEEP_VALUE: Record<Role, number> = { magnate: 5, shade: 4, corsair: 3, warden: 3, envoy: 2 };

/**
 * How much more often each claim is the truth than a bluff, as log-odds, before any read of the
 * player. Cheap, popular bluffs sit low; costly ones sit high.
 */
const ACTION_TRUST: Partial<Record<ActionType, number>> = { tax: 1.7, assassinate: 2.1, steal: 1.9, exchange: 1.9 };
const BLOCK_TRUST: Partial<Record<ActionType, number>> = { foreignAid: 1.8, steal: 1.5, assassinate: 1.7 };
const DESPERATE_TRUST = 0.2;

/** How far the claim behind `act` can be taken at face value (log-odds). */
export function trustIn(_g: Game, act: Act): number {
  return ACTION_TRUST[act.type] ?? 1;
}

/** How far a block of `act` by `blocker` can be taken at face value (log-odds). */
export function trustInBlock(_g: Game, act: Act, blocker: Player): number {
  // A block that is the blocker's only way to stay in the game proves very little.
  if (KILLS.includes(act.type) && liveCards(blocker).length === 1) return DESPERATE_TRUST;
  return BLOCK_TRUST[act.type] ?? 1;
}

/** Actions that cost the target a card. */
const KILLS: ActionType[] = ["assassinate", "coup"];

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
export function suspicion(g: Game, viewer: Player, claimant: Player, role: Role, trust: number): number {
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

function faceUp(g: Game, role: Role): number {
  let n = 0;
  for (const p of g.players) for (const c of p.cards) if (c.revealed && c.role === role) n++;
  return n;
}

/**
 * Chance that somebody challenges if `me` claims `role` now, judged from what the table can see
 * and how each opponent has behaved. For a block, `blocking` is the action being blocked: the
 * player behind it has far more reason to call than anyone else.
 */
export function challengeRisk(g: Game, me: Player, role: Role, blocking?: Act): number {
  if (faceUp(g, role) >= COPIES_PER_ROLE) return 1;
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

  let quiet = 1;
  for (const f of foes) {
    const fd = dossierOf(g, f.id);
    // How much more (or less) than expected this opponent has been calling.
    const habit = (fd.challenged + base * prior) / (fd.faced + prior) / base;
    let q: number;
    if (blocking) q = f.id === blocking.actorId ? (kill ? TUNE.killBlockCallRate : TUNE.blockCallRate) : base * 0.4;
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

/**
 * What it is worth to `challenger` to catch `liar` bluffing, in coins, beyond the card: the
 * bounty in hand, and what it takes out of the liar's purse (after `refund`, a cost that comes
 * back to them first). A liar who is about to be exiled loses those coins anyway.
 */
function bountyGain(g: Game, challenger: Player, liar: Player, refund = 0): number {
  if (CHALLENGE_BOUNTY <= 0) return 0;
  const exiled = liveCards(liar).length <= 1;
  const taken = exiled ? 0 : Math.min(CHALLENGE_BOUNTY, liar.coins + refund);
  return CHALLENGE_BOUNTY + reach(challenger, CHALLENGE_BOUNTY) + taken * rivalry(g);
}

/** What being caught in a bluff costs `bot` on top of the card: its coins, and the caller's gain. */
function bountyLoss(g: Game, bot: Player): number {
  if (CHALLENGE_BOUNTY <= 0 || liveCards(bot).length <= 1) return 0;
  return Math.min(CHALLENGE_BOUNTY, bot.coins) + CHALLENGE_BOUNTY * rivalry(g);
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
      return 3 + reach(bot, 3);
    case "steal": {
      const amount = Math.min(2, t?.coins ?? 0);
      if (!t || amount === 0) return null;
      let v = amount * (1 + rivalry(g)) + reach(bot, amount);
      // Keeps them from affording a Coup next turn.
      if (t.coins >= ACTIONS.coup.cost && t.coins - amount < ACTIONS.coup.cost) v += 2.5;
      return v;
    }
    case "assassinate":
      // The same kill as a Coup for 4 coins less.
      return t ? 0.55 * killValue(g, t) + 1.5 + (ACTIONS.coup.cost - ACTIONS.assassinate.cost) : null;
    case "coup":
      return t ? 0.55 * killValue(g, t) + 1.5 + ACTIONS.coup.cost : null;
    case "exchange": {
      // Worth more the weaker the hand.
      const weakness = liveCards(bot).reduce((s, c) => s + Math.max(0, 4 - KEEP_VALUE[c.role]), 0);
      return 0.6 + 0.55 * weakness;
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
    case "coup":
      return mine ? ownLoss(cards) : 0;
    case "steal":
      return mine ? Math.min(2, bot.coins) * (1 + rivalry(g)) : 0;
    case "tax":
      return 3 * rivalry(g);
    case "foreignAid":
      return 2 * rivalry(g);
    case "exchange":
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
      const proof = bot.cards.findIndex((c) => !c.revealed && c.role === ph.claimedRole);
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(g, bot) };
    }
    case "loseInfluence":
      return { type: "reveal", cardIndex: leastValuableCard(g, bot) };
    case "exchange": {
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
        const risk = challengeRisk(g, bot, info.claim);
        if (hasRole(bot, info.claim)) {
          // Being called on the truth costs the caller a card.
          ev = w + risk * 0.6 * TUNE.card * share(g);
        } else {
          if (risk >= 1) continue;
          // Caught: the action fails, its cost comes back, a card is gone and the bounty paid.
          ev = (1 - risk) * w - risk * (ownLoss(liveCards(bot).length) + bountyLoss(g, bot)) - reluctance(bot);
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

  if (info.claim && canChallenge(g, bot)) {
    const p = hunch(suspicion(g, bot, actor, info.claim, trustIn(g, act)));
    if (p >= 1) return { type: "challenge" };
    const win = foeLoss(g, actor) + bountyGain(g, bot, actor, info.cost);
    options.push({ move: { type: "challenge" }, ev: p * win - (1 - p) * backfire * TUNE.caution + doubt(bot) });
  }

  for (const role of blockOptions(g, bot)) {
    const risk = challengeRisk(g, bot, role, act);
    if (hasRole(bot, role)) {
      options.push({ move: { type: "block", role }, ev: risk * 0.5 * foeLoss(g, actor) });
    } else if (risk < 1) {
      const caught = backfire + bountyLoss(g, bot);
      options.push({ move: { type: "block", role }, ev: -risk * caught * TUNE.caution - 0.5 * reluctance(bot) });
    }
  }
  return pick(options, TUNE.responseTemp);
}

/** Someone blocked: accept it or call the blocker's claim. */
function respondToBlock(g: Game, bot: Player, ph: Extract<Phase, { type: "respondBlock" }>): Move {
  const act = ph.act;
  const blocker = g.players.find((p) => p.id === ph.block.blockerId)!;
  const p = hunch(suspicion(g, bot, blocker, ph.block.role, trustInBlock(g, act, blocker)));
  if (p >= 1) return { type: "challenge" };

  let win = foeLoss(g, blocker) + bountyGain(g, bot, blocker);
  if (act.actorId === bot.id) {
    // My action goes ahead after all, against a purse the bounty has already been taken from.
    let target = g.players.find((x) => x.id === act.targetId);
    if (target?.id === blocker.id) target = { ...target, coins: Math.max(0, target.coins - CHALLENGE_BOUNTY) };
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
