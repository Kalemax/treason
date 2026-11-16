// Server-side bots. Bots have no process of their own: whenever a request touches a game whose
// bots are due (see botDueAt), runBots() lets each waiting bot make its move.
//
// Strategy: bots play their real cards when they can, occasionally bluff Tax, and only
// challenge when card counting says the claim is a lie with more than 80% probability.
import {
  ACTIONS,
  ALL_ROLES,
  COPIES_PER_ROLE,
  MUST_COUP_AT,
  type ActionType,
  type Role,
} from "./roles";
import { applyMove, availableActions, blockOptions, canChallenge, isAlive, type Game, type Move, type Player } from "./engine";

/** Pause before bots act, so humans can follow what happened. */
export const BOT_DELAY_MS = 1500;
/** Bots challenge only when the chance the claimant is lying is above this. */
export const CHALLENGE_THRESHOLD = 0.8;
const BLUFF_TAX_CHANCE = 0.2;

/** How much a bot wants to keep each character (higher = keep). */
const KEEP_VALUE: Record<Role, number> = { magnate: 5, shade: 4, corsair: 3, warden: 3, envoy: 2 };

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

function fallbackMove(g: Game, bot: Player): Move {
  const ph = g.phase;
  if (ph.type === "action") return bot.coins >= MUST_COUP_AT ? coupMove(g, bot) : { type: "action", action: "income" };
  if (ph.type === "exchange") return { type: "exchange", keep: Array.from({ length: ph.keepCount }, (_, i) => i) };
  if (ph.type === "challengeDefense" || ph.type === "loseInfluence")
    return { type: "reveal", cardIndex: bot.cards.findIndex((c) => !c.revealed) };
  return { type: "pass" };
}

// ---------------------------------------------------------------- decisions

function chooseMove(g: Game, bot: Player): Move {
  const ph = g.phase;
  switch (ph.type) {
    case "action":
      return chooseAction(g, bot);

    case "respondAction": {
      const actor = g.players.find((p) => p.id === ph.act.actorId)!;
      const claim = ACTIONS[ph.act.type].claim;
      if (claim && canChallenge(g, bot) && lieProbability(g, bot, actor, claim) > CHALLENGE_THRESHOLD)
        return { type: "challenge" };
      const blocks = blockOptions(g, bot);
      if (blocks.length) {
        const real = blocks.find((r) => hasRole(bot, r));
        if (real) return { type: "block", role: real };
        // Last influence and about to be assassinated: bluffing is the only way out.
        if (ph.act.type === "assassinate" && liveCards(bot).length === 1) return { type: "block", role: blocks[0] };
      }
      return { type: "pass" };
    }

    case "respondBlock": {
      const blocker = g.players.find((p) => p.id === ph.block.blockerId)!;
      if (lieProbability(g, bot, blocker, ph.block.role) > CHALLENGE_THRESHOLD) return { type: "challenge" };
      return { type: "pass" };
    }

    case "challengeDefense": {
      const proof = bot.cards.findIndex((c) => !c.revealed && c.role === ph.claimedRole);
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(bot) };
    }

    case "loseInfluence":
      return { type: "reveal", cardIndex: leastValuableCard(bot) };

    case "exchange": {
      const ranked = ph.options
        .map((role, i) => ({ role, i }))
        .sort((a, b) => KEEP_VALUE[b.role] - KEEP_VALUE[a.role]);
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

function chooseAction(g: Game, bot: Player): Move {
  const can = new Set<ActionType>(availableActions(g, bot));
  const opponents = g.players.filter((p) => p.id !== bot.id && isAlive(p));

  if (can.has("coup")) return coupMove(g, bot);

  // Not every time: a Warden can block forever, and saving up for a Coup always works.
  if (can.has("assassinate") && hasRole(bot, "shade") && Math.random() < 0.6) return { type: "action", action: "assassinate", targetId: biggestThreat(opponents).id };
  if (hasRole(bot, "magnate")) return { type: "action", action: "tax" };

  const richest = [...opponents].sort((a, b) => b.coins - a.coins)[0];
  // Steals and exchanges can be blocked or gain nothing, so mix in safe coin-gaining moves
  // to keep bots from looping forever (e.g. two Corsairs blocking each other).
  if (hasRole(bot, "corsair") && richest && richest.coins >= 2 && Math.random() < 0.6)
    return { type: "action", action: "steal", targetId: richest.id };

  const hasStrongCard = hasRole(bot, "shade") || hasRole(bot, "corsair");
  if (hasRole(bot, "envoy") && !hasStrongCard && Math.random() < 0.5) return { type: "action", action: "exchange" };

  if (Math.random() < BLUFF_TAX_CHANCE) return { type: "action", action: "tax" };
  return { type: "action", action: Math.random() < 0.5 ? "foreignAid" : "income" };
}

function coupMove(g: Game, bot: Player): Move {
  const opponents = g.players.filter((p) => p.id !== bot.id && isAlive(p));
  return { type: "action", action: "coup", targetId: biggestThreat(opponents).id };
}

/** Most influence first, then most coins. */
function biggestThreat(players: Player[]): Player {
  return [...players].sort((a, b) => liveCards(b).length - liveCards(a).length || b.coins - a.coins)[0];
}

// ---------------------------------------------------------------- card counting

function liveCards(p: Player) {
  return p.cards.filter((c) => !c.revealed);
}

function hasRole(p: Player, r: Role) {
  return liveCards(p).some((c) => c.role === r);
}

function leastValuableCard(p: Player): number {
  let best = -1;
  p.cards.forEach((c, i) => {
    if (c.revealed) return;
    if (best < 0 || KEEP_VALUE[c.role] < KEEP_VALUE[p.cards[best].role]) best = i;
  });
  return best;
}

/**
 * Chance that `claimant` holds none of `role`, using only what `bot` can see: its own hand
 * and every face-up card. The claimant's hidden cards are treated as a random draw from the
 * cards the bot can't account for.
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
