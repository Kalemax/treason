// How the bots weigh pair claims in Twins (lib/variants/twins.ts). lib/bots.ts calls into this
// only for pair actions and Bulwark, so none of it touches any other game.
//
// A true pair is rare (about 3% of two-card hands hold two of a given character, against 42% for
// one), so pair claims are judged on their own odds: card counting for two copies, shifted by
// what the table has seen (claiming that character all along, a pair claim nobody dared call, a
// fresh hand from the Court, or being caught without the pair before).
import { COPIES_PER_ROLE, type ActionType, type Role } from "../roles";
import { courtSize } from "../rules";
import { dossierOf } from "../dossier";
import { isAlive, type Game, type Player } from "../engine";

/**
 * What holding two of a character adds over holding one of it and one of something else, when
 * choosing cards to keep. A pair narrows what can be claimed honestly and dies with either card,
 * so only the strong pair powers are worth chasing.
 */
const PAIR_KEEP: Partial<Record<Role, number>> = { magnate: 2.6, shade: 2.2, warden: 1.6, corsair: 1.2, envoy: 0.3 };

/**
 * The table calls pair claims far more often than single claims: PAIR_CALL is the chance one
 * opponent calls a fresh pair claim, by player count, before anything is known of them, and
 * PAIR_BLOCK_CALL the chance the attacker calls a Bulwark. PAIR_RELUCTANCE is the extra standing
 * dislike, in coins, of bluffing one: a caught pair bluff is a card gone for a rare boast.
 */
export const PAIR_CALL = { 2: 0.55, 3: 0.35, more: 0.28 };
export const PAIR_BLOCK_CALL = 0.55;
export const PAIR_RELUCTANCE = 1.2;

/**
 * How much more often each pair claim is the truth than a bluff, as log-odds, on top of the far
 * lower odds of holding two (see pairProbability). Set for three players.
 */
const PAIR_TRUST: Partial<Record<ActionType, number>> = { windfall: 3.6, ambush: 4.3, plunder: 4.5, grandExchange: 5.0 };
const BULWARK_TRUST = 3.6;
/** How much more a pair claim is believed for each player at the table beyond three. */
const PAIR_CROWD = 0.35;

const liveCards = (p: Player) => p.cards.filter((c) => !c.revealed);
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/**
 * A pair bluff has to get past every opponent, so the more of them there are the rarer it is and
 * the likelier a pair claim is true.
 */
function pairCrowd(g: Game): number {
  return PAIR_CROWD * (g.players.filter(isAlive).length - 3);
}

/** How far a pair action's claim can be taken at face value (log-odds). */
export function pairTrust(g: Game, action: ActionType): number {
  return (PAIR_TRUST[action] ?? 1) + pairCrowd(g);
}

/** How far a Bulwark can be taken at face value (log-odds). */
export function bulwarkTrust(g: Game): number {
  return BULWARK_TRUST + pairCrowd(g);
}

/** Does `p` really hold what is claimed: one of `r`, or two of it for a pair? */
export function backs(p: Player, r: Role, pair = false): boolean {
  const n = liveCards(p).filter((c) => c.role === r).length;
  return pair ? n >= 2 : n >= 1;
}

/**
 * Chance that `claimant` holds two (or more) of `role`, by card counting alone, in the same style
 * as lieProbability: their hidden cards are a random draw from what `bot` cannot see.
 */
export function pairProbability(g: Game, bot: Player, claimant: Player, role: Role): number {
  const known: Role[] = [...liveCards(bot).map((c) => c.role)];
  for (const p of g.players) for (const c of p.cards) if (c.revealed) known.push(c.role);
  const total = courtSize(g) - known.length;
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

/**
 * What the table has seen that bears on a pair claim (log-odds): a player who keeps claiming
 * that character, has claimed the pair before, or has just picked cards from the Court is more
 * credible; one already caught without the pair is not.
 */
export function pairRead(g: Game, p: Player, role: Role): number {
  const d = dossierOf(g, p.id);
  const lean = d.lean[role] ?? 0;
  let x = lean > 0 ? lean * 0.6 : lean * 0.5;
  // A pair claim nobody dared call is the strongest public evidence there is.
  x += 1.1 * Math.min(2, d.pairStood?.[role] ?? 0);
  if (d.swapped) x += 0.7;
  if (d.noPair?.[role]) x -= 1.5;
  return x;
}

/** Chance that `subject` holds two of `role` as `viewer` sees it. */
export function pairHoldChance(g: Game, viewer: Player, subject: Player, role: Role): number {
  const prior = pairProbability(g, viewer, subject, role);
  if (prior <= 0) return 0;
  return sigmoid(logit(Math.min(prior, 0.999)) + pairRead(g, subject, role));
}

/** Chance that a claim to hold two of `role` is a bluff, as `viewer` judges it. */
export function pairSuspicion(g: Game, viewer: Player, claimant: Player, role: Role, trust: number): number {
  const prior = pairProbability(g, viewer, claimant, role);
  if (prior <= 0) return 1;
  const d = dossierOf(g, claimant.id);
  let x = logit(Math.min(prior, 0.999)) + trust + pairRead(g, claimant, role);
  x += clamp(0.45 * d.proven - 0.35 * d.caught, -1.05, 1.35);
  return clamp(1 - sigmoid(x), 0.001, 0.998);
}

/** Chance nobody stops an action that only a pair block (Bulwark) can stop, aimed at `t`. */
export function pairBlockOpenChance(g: Game, bot: Player, t: Player, blockers: Role[]): number {
  // Only a target with two cards may claim the pair, and a bluffed one is very rare.
  if (liveCards(t).length < 2) return 1;
  let holds = 0;
  for (const r of blockers) holds = Math.max(holds, pairHoldChance(g, bot, t, r));
  return 1 - (holds * 0.98 + (1 - holds) * 0.02);
}

/**
 * Which 2 of `options` to keep after an exchange in Twins: the best two characters, unless two of
 * a kind are worth more kept as a pair. `value` is the bot's keep value of a character.
 */
export function chooseKeepPair(options: Role[], value: (r: Role) => number): number[] {
  const v = options.map(value);
  let best: number[] = [0, 1];
  let bestV = -Infinity;
  for (let i = 0; i < options.length; i++)
    for (let j = i + 1; j < options.length; j++) {
      const same = options[i] === options[j];
      // Two of a kind is worth its pair power, less what a second distinct character offers.
      const total = v[i] + v[j] + (same ? (PAIR_KEEP[options[i]] ?? 2.5) - 2.5 : 0);
      if (total > bestV) (bestV = total), (best = [i, j]);
    }
  return best;
}
