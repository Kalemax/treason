// The original, honest bot, kept as a sparring partner for `npm run sim`: it plays the cards it
// holds, almost never bluffs, and challenges only when card counting makes a lie 80%+ likely.
// The current bots (lib/bots.ts) should beat it comfortably.
import { ACTIONS, MUST_COUP_AT, type ActionType, type Role } from "../lib/roles";
import { availableActions, blockOptions, canChallenge, isAlive, legalTargets, spared, type Game, type Move, type Player } from "../lib/engine";
import { backs, fallbackMove, lieProbability } from "../lib/bots";
import { pairBlockOf } from "../lib/variants/twins";
import { rosesAndThorns } from "../lib/variants/roseThorn";

const CHALLENGE_THRESHOLD = 0.8;
const BLUFF_TAX_CHANCE = 0.2;
// The old bot predates the Rival Court: it never claims a rival, but it can hold them, keep
// them, block with them honestly and answer their prompts.
const KEEP_VALUE: Record<Role, number> = {
  magnate: 5,
  shade: 4,
  corsair: 3,
  warden: 3,
  envoy: 2,
  usurer: 4,
  poisoner: 4,
  castellan: 3,
  brigand: 3,
  changeling: 2,
  confessor: 2,
};

const liveCards = (p: Player) => p.cards.filter((c) => !c.revealed);
const hasRole = (p: Player, r: Role) => liveCards(p).some((c) => c.role === r);

function leastValuableCard(p: Player): number {
  let best = -1;
  p.cards.forEach((c, i) => {
    if (c.revealed) return;
    if (best < 0 || KEEP_VALUE[c.role] < KEEP_VALUE[p.cards[best].role]) best = i;
  });
  return best;
}

function biggestThreat(players: Player[]): Player {
  return [...players].sort((a, b) => liveCards(b).length - liveCards(a).length || b.coins - a.coins)[0];
}

export function legacyMove(g: Game, bot: Player): Move {
  const ph = g.phase;
  switch (ph.type) {
    case "action": {
      const can = new Set<ActionType>(availableActions(g, bot));
      // Only players it may act against (the house rule, in Rose & Thorn).
      const opponents = legalTargets(g, bot, "coup");
      if (can.has("coup")) return { type: "action", action: "coup", targetId: biggestThreat(opponents).id };
      if (can.has("assassinate") && hasRole(bot, "shade") && Math.random() < 0.6)
        return { type: "action", action: "assassinate", targetId: biggestThreat(opponents).id };
      if (hasRole(bot, "magnate")) return { type: "action", action: "tax" };
      const richest = [...opponents].sort((a, b) => b.coins - a.coins)[0];
      if (hasRole(bot, "corsair") && richest && richest.coins >= 2 && Math.random() < 0.6)
        return { type: "action", action: "steal", targetId: richest.id };
      const strong = hasRole(bot, "shade") || hasRole(bot, "corsair");
      if (hasRole(bot, "envoy") && !strong && Math.random() < 0.5) return { type: "action", action: "exchange" };
      if (rosesAndThorns(g) && hasRole(bot, "confessor") && !strong && Math.random() < 0.5) return { type: "action", action: "consult" };
      if (bot.coins >= MUST_COUP_AT) return { type: "action", action: "coup", targetId: biggestThreat(opponents).id };
      if (Math.random() < BLUFF_TAX_CHANCE) return { type: "action", action: "tax" };
      return { type: "action", action: Math.random() < 0.5 ? "foreignAid" : "income" };
    }
    case "respondAction": {
      const actor = g.players.find((p) => p.id === ph.act.actorId)!;
      const claim = ACTIONS[ph.act.type].claim;
      if (claim && canChallenge(g, bot) && lieProbability(g, bot, actor, claim) > CHALLENGE_THRESHOLD)
        return { type: "challenge" };
      const blocks = blockOptions(g, bot);
      // Twins: it knows nothing of pair claims beyond using a real Bulwark.
      if (pairBlockOf(g, ph.act.type)) {
        const real = blocks.find((r) => backs(bot, r, true));
        return real ? { type: "block", role: real } : { type: "pass" };
      }
      if (blocks.length) {
        const real = blocks.find((r) => hasRole(bot, r));
        if (real) return { type: "block", role: real };
        if (ph.act.type === "assassinate" && liveCards(bot).length === 1) return { type: "block", role: blocks[0] };
      }
      return { type: "pass" };
    }
    case "respondBlock": {
      const blocker = g.players.find((p) => p.id === ph.block.blockerId)!;
      if (!ph.block.pair && lieProbability(g, bot, blocker, ph.block.anyOf ?? ph.block.role) > CHALLENGE_THRESHOLD) return { type: "challenge" };
      return { type: "pass" };
    }
    case "challengeDefense": {
      const proof = backs(bot, ph.claimedRole, ph.pair) ? bot.cards.findIndex((c) => !c.revealed && c.role === ph.claimedRole) : -1;
      return { type: "reveal", cardIndex: proof >= 0 ? proof : leastValuableCard(bot) };
    }
    case "loseInfluence":
      // Lost a challenge against a Denounce of it: the named card is not its to give up.
      if (spared(bot, ph.next)) return fallbackMove(g, bot);
      return { type: "reveal", cardIndex: leastValuableCard(bot) };
    case "antidote":
      return { type: "antidote", pay: true };
    case "masquerade":
      return { type: "give", cardIndex: leastValuableCard(bot) };
    case "exchange": {
      const ranked = ph.options.map((role, i) => ({ role, i })).sort((a, b) => KEEP_VALUE[b.role] - KEEP_VALUE[a.role]);
      const keep: number[] = [];
      const seen = new Set<Role>();
      for (const c of ranked) if (keep.length < ph.keepCount && !seen.has(c.role)) (keep.push(c.i), seen.add(c.role));
      for (const c of ranked) if (keep.length < ph.keepCount && !keep.includes(c.i)) keep.push(c.i);
      return { type: "exchange", keep };
    }
    case "showCard":
    case "examine": {
      // Predates the Confessor: shows its first card and never forces a swap.
      return fallbackMove(g, bot);
    }
  }
  return { type: "pass" };
}
