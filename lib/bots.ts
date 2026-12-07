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
import { ACTIONS, COPIES_PER_ROLE, MUST_COUP_AT, claimOf, type ActionType, type Role } from "./roles";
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
  spared,
  type Act,
  type Game,
  type Move,
  type MaskNote,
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
import {
  QUESTION_PAY,
  canTarget,
  confessorReworked,
  houseOf,
  legalTargets,
  notesOn,
  otherHouse,
  rosesAndThorns,
  type House,
} from "./variants/roseThorn";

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
  showCard: 2200,
  examine: 2400,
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
  /** Reworked Confessor: how much of a certain Denounce's worth a look at a card is credited with (it may change first). */
  peek: 0.25,
  /** Reworked Confessor: how much likelier someone about to lose a card to a Denounce is to call the Confessor claim. */
  hitCall: 0.35,
  /** Reworked Confessor: coins of Denounce risk per repeat of the same true claim. */
  exposure: 0.35,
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
  // Rose & Thorn
  confessor: 2.5,
};

/**
 * How much more often each claim is the truth than a bluff, as log-odds, before any read of the
 * player. Cheap, popular bluffs sit low; costly ones sit high. For Pilfer (Rose & Thorn's inverted
 * claim, "I hold no Magnate") it is how far the claim lowers the chance they hold one.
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
// Rose & Thorn's claims.
Object.assign(ACTION_TRUST, { consult: 1.8, question: 1.8, denounce: 2.5, pilfer: 2.4 });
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
    case "examine":
      return bot(ph.act.actorId);
    case "showCard":
      return bot(ph.act.targetId);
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
    return { type: "action", action: "coup", targetId: legalTargets(g, bot, "coup")[0]?.id };
  }
  if (ph.type === "exchange") return { type: "exchange", keep: Array.from({ length: ph.keepCount }, (_, i) => i) };
  if (ph.type === "antidote") return { type: "antidote", pay: bot.coins >= ANTIDOTE_PRICE };
  if (ph.type === "masquerade") return { type: "give", cardIndex: bot.cards.findIndex((c) => !c.revealed) };
  if (ph.type === "showCard") return { type: "show", cardIndex: bot.cards.findIndex((c) => !c.revealed) };
  if (ph.type === "examine") return { type: "examine", swap: false };
  if (ph.type === "loseInfluence" && spared(bot, ph.next)) return { type: "reveal", cardIndex: leastValuableCard(g, bot, spared(bot, ph.next)) };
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
  // Rose & Thorn: hidden cards this bot knows for certain (it Questioned them, or the table worked them out).
  for (const p of g.players) if (p.id !== bot.id) known.push(...knownCards(g, bot, p));
  const sure = claimant.id === bot.id ? [] : knownCards(g, bot, claimant);
  if (roles.some((r) => sure.includes(r))) return 0;
  k -= sure.length;
  const unknownTotal = courtSize(g) - known.length;
  // A claim of "any of these" is a lie only if the claimant holds none of them.
  const unknownOfRole = roles.reduce((n, r) => n + COPIES_PER_ROLE - known.filter((k) => k === r).length, 0);
  if (k <= 0 || unknownOfRole <= 0) return 1;
  let pNone = 1;
  for (let i = 0; i < k; i++) pNone *= (unknownTotal - unknownOfRole - i) / (unknownTotal - i);
  return Math.max(0, pNone);
}

/**
 * The Rival Court: what `bot` privately knows about other players' face-down cards (the cards it
 * handed over in a Masquerade, or that were taken from it), still where it left them. Server-side
 * only; the view sends each player nothing but their own.
 */
export function privateNotes(g: Game, bot: Player): MaskNote[] {
  return (g.maskNotes ?? []).filter((n) => {
    if (n.viewer !== bot.id || n.subject === bot.id) return false;
    const c = g.players.find((p) => p.id === n.subject)?.cards[n.cardIndex];
    return !!c && !c.revealed;
  });
}

/**
 * Face-down cards of `subject` that `viewer` knows for certain: cards `viewer` saw when
 * Questioning them (its own private notes, which no one else can read), and anything the whole
 * table has worked out (see Dossier.holds). Nothing here is more than a human in that seat knows.
 * Always empty outside Rose & Thorn.
 */
export function knownCards(g: Game, viewer: Player, subject: Player): Role[] {
  if (subject.id === viewer.id) return liveCards(viewer).map((c) => c.role);
  const out: Role[] = notesOn(g, viewer.id, subject.id).map((n) => n.role);
  const left = [...out];
  for (const r of dossierOf(g, subject.id).holds ?? []) {
    // A publicly known card may be the very one I saw.
    const i = left.indexOf(r);
    if (i >= 0) left.splice(i, 1);
    else out.push(r);
  }
  return out.slice(0, liveCards(subject).length);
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

/**
 * Rose & Thorn: chance that an inverted claim ("I hold no `role`", as Pilfer makes) is a bluff:
 * the chance they hold one after all. Exactly 1 when `viewer` knows they hold it.
 */
export function denialSuspicion(g: Game, viewer: Player, claimant: Player, role: Role, trust: number): number {
  const prior = 1 - lieProbability(g, viewer, claimant, role);
  if (prior >= 1) return 1;
  if (prior <= 0) return 0.001;
  const d = dossierOf(g, claimant.id);
  // A story of holding it counts fully against the denial.
  let x = logit(clamp(prior, 0.001, 0.999)) - trust + (d.lean[role] ?? 0);
  x += clamp(0.35 * d.caught - 0.45 * d.proven, -1.35, 1.05);
  return clamp(sigmoid(x), 0.001, 0.998);
}

/** How far a claim behind `act` is doubted by `viewer`, whichever way round the claim is. */
export function claimSuspicion(g: Game, viewer: Player, act: Act): number {
  const claim = claimOf(act.type);
  const actor = g.players.find((p) => p.id === act.actorId)!;
  if (!claim) return 0;
  if (claim.inverted) return denialSuspicion(g, viewer, actor, claim.role, trustIn(g, act));
  return suspicion(g, viewer, actor, claim.role, trustIn(g, act), ACTIONS[act.type].pair);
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
export function challengeRisk(g: Game, me: Player, role: Role, blocking?: Act, pair = false, doomed?: Player, inverted = false): number {
  // Every copy face up: a claim of one is certainly false, a denial (Rose & Thorn's Pilfer) certainly true.
  if (faceUp(g, role) >= COPIES_PER_ROLE - (pair ? 1 : 0)) return inverted ? 0 : 1;
  const foes = opponents(g, me);
  const n = foes.length + 1;
  const rates = bountyFor(g) ? BOUNTY_BOTS : TUNE;
  const base = n === 2 ? rates.callRate[2] : n === 3 ? rates.callRate[3] : rates.callRate.more;
  const prior = TUNE.callRatePrior;
  const d = dossierOf(g, me.id);

  // How the claim looks from across the table.
  let heat = 1 + 0.7 * faceUp(g, role);
  const lean = d.lean[role] ?? 0;
  if (inverted) {
    // Denying a character I have been claiming (or am known to hold) is asking to be called.
    heat = 1 - 0.25 * faceUp(g, role);
    if ((d.holds ?? []).includes(role)) return 1;
    if (lean > 0.5) heat *= 3;
    else if (lean < -1) heat *= 0.65;
  } else {
    if (lean < -1) heat *= 3;
    else if (lean > 0.5) heat *= 0.65;
    if (!d.stood[role] && storyRoles(g, me).length >= liveCards(me).length) heat *= 1.4;
  }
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
    // Rose & Thorn: someone who Questioned me knows a card of mine, and I know which one they saw.
    const seen = notesOn(g, f.id, me.id).map((x) => x.role);
    let cap = 0.92;
    if (seen.length && liveCards(me).length > 0) {
      const contradicts = inverted ? seen.includes(role) : seen.length >= liveCards(me).length && !seen.includes(role);
      if (contradicts) (q = 1), (cap = 0.97);
      else if (!inverted && seen.includes(role)) q *= 0.2;
      else q *= 1.5;
    }
    quiet *= 1 - Math.min(cap, q * habit * heat);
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

/**
 * What a card knocked out of `t` is worth to me when I pay for it, priced as a Coup prices it (the
 * Coup's own 7 coins included, so a cheaper kill shows up as coins saved).
 */
function killWorth(g: Game, t: Player): number {
  return 0.55 * killValue(g, t) + 1.5 + ACTIONS.coup.cost;
}

/** Reworked Confessor: the character `bot` would do best to name against `t`, and the chance it hits (a card it saw is certain). */
export function bestDenounce(g: Game, bot: Player, t: Player): { role: Role; p: number } {
  let best: { role: Role; p: number } = { role: courtRoles(g)[0], p: -1 };
  for (const role of courtRoles(g)) {
    const p = holdChance(g, bot, t, role) + Math.random() * 0.01;
    if (p > best.p) best = { role, p: Math.min(1, p) };
  }
  return best;
}

/** How soon I could pay for a Denounce: 1 now (after a Question's coin), less if it is further off. */
function denounceReach(bot: Player, extra = 0): number {
  const coins = bot.coins + extra;
  const cost = ACTIONS.denounce.cost;
  return coins >= cost ? 1 : coins + 3 >= cost ? 0.5 : 0.15;
}

/** A living rival who has seen one of my cards (I know: I watched them look) and could act on it. */
function readBy(g: Game, bot: Player): Player[] {
  return opponents(g, bot).filter((f) => notesOn(g, f.id, bot.id).length > 0 && canTarget(g, f, bot));
}

/**
 * How exposed my open play leaves me to a Denounce: honest claims told again and again make me
 * an easy read for anyone with the coins. 0 when no rival can Denounce me soon.
 */
function denounceThreat(g: Game, bot: Player): number {
  let t = 0;
  for (const f of opponents(g, bot)) if (canTarget(g, f, bot)) t += f.coins >= ACTIONS.denounce.cost ? 1 : f.coins + 2 >= ACTIONS.denounce.cost ? 0.4 : 0;
  return Math.min(1, t * 0.6);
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
  // Rose & Thorn: my own house may not block me.
  for (const f of opponents(g, bot).filter((x) => canTarget(g, x, bot))) {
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
    case "consult":
    case "pilfer":
    case "question":
    case "denounce":
    case "defect":
    case "sway":
      return rosePayoff(g, bot, action, t);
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
    case "consult":
      return 0.6 * rivalry(g);
    case "pilfer":
      return (g.alms ?? 0) * rivalry(g);
    case "question":
      if (!confessorReworked(g)) return mine ? (cards === 1 ? 2.5 : 1.5) : 0;
      // A card of mine is seen, and may be taken from me or Denounced; and they gain a coin.
      return (
        (mine ? (cards === 1 ? 2.5 : 1.5) + 0.5 * denounceReach(actorOf(g, act), QUESTION_PAY) * ownLoss(cards) * 0.3 : 0) +
        QUESTION_PAY * rivalry(g)
      );
    case "denounce":
      if (!mine || !act.role) return 0;
      // I know whether it hits (a card lost to a challenge first is never the one it names).
      // A miss only tells the table what I lack.
      return hasRole(bot, act.role) ? ownLoss(cards) : 0.4;
    default:
      return 0;
  }
}

function actorOf(g: Game, act: Act): Player {
  return g.players.find((p) => p.id === act.actorId)!;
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
      // Caught holding what I denied (Pilfer): any card will do, so give up the least useful.
      if (ph.inverted) return { type: "reveal", cardIndex: leastValuableCard(g, bot) };
      const roles = ph.anyOf ?? [ph.claimedRole];
      // A pair (Twins) is proven only by holding both; otherwise give up the card worth least.
      const proof = ph.pair && !roles.some((r) => backs(bot, r, true)) ? -1 : bot.cards.findIndex((c) => !c.revealed && roles.includes(c.role));
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(g, bot) };
    }
    case "loseInfluence":
      // Lost a challenge against a Denounce of me: the card it names is not mine to give up.
      return { type: "reveal", cardIndex: leastValuableCard(g, bot, spared(bot, ph.next)) };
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
    case "showCard":
      return { type: "show", cardIndex: cardToShow(g, bot) };
    case "examine":
      return chooseExamine(g, bot, ph);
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

/** My turn: weigh every action against every (legal) target, bluffs included. */
function chooseAction(g: Game, bot: Player): Move {
  const options: Option[] = [];
  for (const action of availableActions(g, bot)) {
    const info = ACTIONS[action];
    if (action === "defect" || action === "sway") {
      const best = bestConversion(g, bot, action);
      if (best) options.push(best);
      continue;
    }
    const mine: Option[] = [];
    for (const t of info.needsTarget ? (rosesAndThorns(g) ? legalTargets(g, bot, action) : validTargets(g, bot, action)) : [undefined]) {
      const w = worth(g, bot, action, t);
      if (w === null) continue;
      let ev = w;
      const claim = claimOf(action);
      // Reworked Confessor: a Denounce names the character likeliest to hit.
      const named = action === "denounce" && t ? bestDenounce(g, bot, t) : null;
      if (claim) {
        // The victim of an unblockable kill on their last card will nearly always call it.
        const doomed = t && KILLS.includes(action) && !blockersOf(g, action).length && liveCards(t).length === 1 ? t : undefined;
        let risk = challengeRisk(g, bot, claim.role, undefined, info.pair, doomed, claim.inverted);
        // Someone about to lose a card to a Denounce has more reason than anyone to call it.
        if (named) risk = 1 - (1 - risk) * (1 - named.p * TUNE.hitCall);
        const honest = claim.inverted ? !hasRole(bot, claim.role) : backs(bot, claim.role, info.pair);
        if (honest) {
          // Being called on the truth costs the caller a card.
          ev = w + risk * 0.6 * TUNE.card * share(g);
          // The same true claim, told again and again, is what a Denounce feeds on.
          if (!claim.inverted) ev -= exposure(g, bot, claim.role);
        } else {
          if (risk >= 1) continue;
          // Caught: the action fails, its cost comes back, and a card is gone (and the bounty paid).
          ev = (1 - risk) * w - risk * (ownLoss(liveCards(bot).length) + bountyLoss(g, bot)) - reluctance(bot) - (info.pair ? PAIR_RELUCTANCE : 0);
        }
      }
      mine.push({ move: { type: "action", action, ...(t ? { targetId: t.id } : {}), ...(named ? { role: named.role } : {}) }, ev });
    }
    // One look (or one accusation) per turn: weigh only the most promising target.
    if ((action === "question" || action === "denounce") && mine.length > 1)
      mine.splice(0, mine.length, mine.reduce((a, b) => (b.ev > a.ev ? b : a)));
    options.push(...mine);
  }
  if (!options.length) return fallbackMove(g, bot);
  return pick(options, TUNE.actionTemp);
}

/** Someone acted: let it go, call their claim, or block (truthfully or not). */
function respondToAction(g: Game, bot: Player, ph: Extract<Phase, { type: "respondAction" }>): Move {
  const act = ph.act;
  const actor = g.players.find((p) => p.id === act.actorId)!;
  const cards = liveCards(bot).length;
  const hurt = harm(g, bot, act);
  // Losing a challenge or a bluffed block costs a card, and then the action still lands.
  const backfire = ownLoss(cards) + harm(g, bot, act, cards - 1);
  // Denounced on my last card, and it hits: calling it can only save me.
  const caution = act.type === "denounce" && act.targetId === bot.id && cards === 1 && hurt > 1 ? 1 : TUNE.caution;

  const options: Option[] = [{ move: { type: "pass" }, ev: -hurt }];
  const blockers = blockOptions(g, bot);

  const info = ACTIONS[act.type];
  if (claimOf(act.type) && canChallenge(g, bot)) {
    const p = hunch(claimSuspicion(g, bot, act));
    if (p >= 1) return { type: "challenge" };
    // On my last card against a kill I cannot block, losing the challenge costs no more than
    // letting it land: nothing to lose by calling.
    const doomed = act.targetId === bot.id && KILLS.includes(act.type) && cards === 1 && !blockers.length;
    const win = foeLoss(g, actor) + bountyGain(g, bot, actor, info.cost);
    options.push({ move: { type: "challenge" }, ev: p * win - (1 - p) * backfire * (doomed ? 1 : caution) + doubt(bot) + TUNE.zeal * crowd(g) });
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

/** The card I can best spare; never one of `keep` while I hold anything else. */
function leastValuableCard(g: Game, p: Player, keep: Role | null = null): number {
  let best = -1;
  let bestValue = Infinity;
  const other = p.cards.some((c) => !c.revealed && c.role !== keep);
  p.cards.forEach((c, i) => {
    if (c.revealed) return;
    const v = keepValue(g, p, c.role) + (keep && other && c.role === keep ? 100 : 0);
    if (v < bestValue) (best = i), (bestValue = v);
  });
  return best;
}

// ---------------------------------------------------------------- Rose & Thorn

/** Rose & Thorn's actions, once they resolve (see payoff()). */
function rosePayoff(g: Game, bot: Player, action: ActionType, t?: Player): number | null {
  const reworked = confessorReworked(g);
  switch (action) {
    case "consult": {
      // A smaller Exchange: worth more the weaker the hand; reworked, also a way to shake off a
      // card a rival has seen (they lose track of my hand, so they cannot Denounce it for certain).
      let v = 0.4 + 0.35 * weakness(bot);
      const readers = reworked ? readBy(g, bot) : [];
      if (readers.length) v += 0.45 * ownLoss(liveCards(bot).length) * Math.max(...readers.map((f) => denounceReach(f)));
      return v;
    }
    case "denounce": {
      if (!t) return null;
      // The kill if it hits, a little knowledge if it misses. The price is taken off in worth().
      const { p } = bestDenounce(g, bot, t);
      return p * killWorth(g, t) + (1 - p) * 0.3;
    }
    case "pilfer": {
      const box = g.alms ?? 0;
      if (!box) return null;
      // The coins, and nobody else gets them.
      return box * (1 + 0.5 * rivalry(g)) + reach(g, bot, box);
    }
    case "question": {
      if (!t) return null;
      const live = liveCards(t).length;
      const seen = notesOn(g, bot.id, t.id).length;
      // The one I chose to look at shows me the card they choose: once is enough.
      if (!reworked && seen) return null;
      // Knowing a card makes their next claims readable; a strong one can be sent back to the
      // Court. Worth most against a player down to one card (then I know their whole hand).
      const strong = Math.min(1, holdChance(g, bot, t, "magnate") + holdChance(g, bot, t, "shade"));
      let info = (live === 1 ? 1.5 : 0.5 + 0.7 * strong) * (0.5 + 0.5 * share(g)) + 0.3 * rivalry(g);
      if (!reworked) return info;
      // Reworked: the card is drawn at random, so only an unseen one tells me anything; and it
      // turns a read into a certain Denounce, if I can pay for one before they change it.
      const fresh = Math.max(0, live - seen) / Math.max(1, live);
      const sure = killWorth(g, t) - ACTIONS.denounce.cost;
      const now = Math.max(0, bestDenounce(g, bot, t).p * killWorth(g, t) - ACTIONS.denounce.cost);
      info += TUNE.peek * denounceReach(bot, QUESTION_PAY) * Math.max(0, sure - now);
      return QUESTION_PAY + reach(g, bot, QUESTION_PAY) + fresh * info;
    }
  }
  // Defect and Sway are weighed separately (see conversion()).
  return null;
}

/** How much of my hand is weak, for deciding whether a swap with the Court is worth a turn. */
function weakness(bot: Player): number {
  return liveCards(bot).reduce((s, c) => s + Math.max(0, 4 - KEEP_VALUE[c.role]), 0);
}

/**
 * Reworked Confessor: how much telling the truth about `role` once more costs me in Denounce
 * risk: nothing for the first claims, a little more each time the table has let the same claim stand.
 */
function exposure(g: Game, bot: Player, role: Role): number {
  if (!confessorReworked(g)) return 0;
  const told = dossierOf(g, bot.id).stood[role] ?? 0;
  if (told < 2) return 0;
  return Math.min(1.5, TUNE.exposure * (told - 1)) * denounceThreat(g, bot);
}

type Houses = Map<string, House>;

function housesNow(g: Game): Houses {
  return new Map(g.players.map((p) => [p.id, houseOf(p)]));
}

/** The house rule (canTarget) for a hypothetical seating of houses. */
function openTo(g: Game, h: Houses, a: Player, b: Player): boolean {
  if (a.id === b.id || !isAlive(b)) return false;
  const alive = g.players.filter(isAlive);
  const ffa = alive.every((p) => h.get(p.id) === h.get(alive[0].id));
  return ffa || h.get(a.id) !== h.get(b.id);
}

/** How ready a player is to strike next turn (0..1), from their purse and what they hold. */
function readiness(g: Game, viewer: Player, p: Player): number {
  if (p.coins >= ACTIONS.coup.cost) return 1;
  const shade = p.id === viewer.id ? (hasRole(p, "shade") ? 1 : 0.25) : holdChance(g, viewer, p, "shade");
  if (p.coins >= ACTIONS.assassinate.cost) return Math.max(p.coins >= 5 ? 0.4 : 0.2, 0.75 * shade);
  return 0.08;
}

/**
 * Where I stand under a seating of houses, in coins: what I can hit (the best target I may
 * act against, scaled by how ready I am to strike) less what can hit me (each rival who may act
 * against me, scaled by how ready they are and by how many others they could pick instead).
 */
function standing(g: Game, bot: Player, h: Houses): number {
  const foes = opponents(g, bot);
  let v = 0;
  const hittable = foes.filter((f) => openTo(g, h, bot, f));
  if (hittable.length) v += 0.4 * readiness(g, bot, bot) * Math.max(...hittable.map((f) => killValue(g, f)));
  for (const f of foes) {
    if (!openTo(g, h, f, bot)) continue;
    const choices = [bot, ...foes].filter((x) => openTo(g, h, f, x)).length;
    v -= (readiness(g, bot, f) * ownLoss(liveCards(bot).length) * 0.6) / Math.max(1, choices);
  }
  return v;
}

/**
 * Defect or Sway: worth the change in standing it buys, less its price (and the coins it puts
 * in the Alms box for someone to Pilfer). Each conversion a bot has already made makes the next
 * one dearer, so it does not flip back and forth.
 */
function conversion(g: Game, bot: Player, action: "defect" | "sway", t?: Player): number | null {
  const made = dossierOf(g, bot.id).conversions ?? 0;
  if (made >= 3) return null;
  const now = housesNow(g);
  const next = new Map(now);
  const who = action === "defect" ? bot : t;
  if (!who) return null;
  next.set(who.id, otherHouse(now.get(who.id)!));
  const cost = costOf(g, action, bot);
  return standing(g, bot, next) - standing(g, bot, now) - cost * (1 + 0.5 * rivalry(g)) - 1.2 * made - 0.5;
}

/** Only the best conversion, and only when it pays: houses are a means, not a pastime. */
function bestConversion(g: Game, bot: Player, action: "defect" | "sway"): Option | null {
  let best: Option | null = null;
  for (const t of ACTIONS[action].needsTarget ? legalTargets(g, bot, action) : [undefined]) {
    const ev = conversion(g, bot, action, t);
    if (ev !== null && ev > 0 && (!best || ev > best.ev)) best = { move: { type: "action", action, ...(t ? { targetId: t.id } : {}) }, ev };
  }
  return best;
}

/** Questioned (rose-thorn): show the card that gives away least (one already claimed, else the weaker). */
function cardToShow(g: Game, bot: Player): number {
  const d = dossierOf(g, bot.id);
  let best = -1;
  let bestScore = Infinity;
  bot.cards.forEach((c, i) => {
    if (c.revealed) return;
    // A card the table already believes I hold tells them nothing new.
    const told = (d.stood[c.role] ?? 0) > 0 || (d.holds ?? []).includes(c.role) ? 2.5 : 0;
    const score = KEEP_VALUE[c.role] - told + Math.random() * 0.5;
    if (score < bestScore) (best = i), (bestScore = score);
  });
  return best;
}

/** How much `role` in a rival's hand hurts me: its own worth, more if it stops what I hold. */
function rivalCardWorth(bot: Player, role: Role): number {
  let v = KEEP_VALUE[role];
  if (role === "warden" && hasRole(bot, "shade")) v += 1.5;
  if ((role === "corsair" || role === "confessor") && hasRole(bot, "corsair")) v += 1;
  return v;
}

/**
 * Looking at a rival's card: send a good one back to the Court, keep the secret of a weak one,
 * and (reworked) leave any card I mean to Denounce soon (a card I know is a certain hit).
 */
function chooseExamine(g: Game, bot: Player, ph: Extract<Phase, { type: "examine" }>): Move {
  const swapEv = (rivalCardWorth(bot, ph.role) - 3.3) * 0.9;
  const t = g.players.find((p) => p.id === ph.act.targetId);
  // Leaving it means I know a card of theirs until it changes.
  let leaveEv = 0.4;
  if (t && confessorReworked(g)) leaveEv += TUNE.peek * denounceReach(bot, QUESTION_PAY) * Math.max(0, killWorth(g, t) - ACTIONS.denounce.cost);
  return pick(
    [
      { move: { type: "examine", swap: true }, ev: swapEv },
      { move: { type: "examine", swap: false }, ev: leaveEv },
    ],
    0.6,
  );
}