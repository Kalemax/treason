// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim            2000 games per table size
//   npm run sim -- 500     500 games per table size
//   npm run sim -- 300 variant=twins     every table plays that variant (lib/variant.ts)
//   npm run sim -- 300 variant=rose-thorn     every table plays that variant
//   npm run sim -- 500 variant=sharper-shade   every table plays that rule set (lib/variant.ts)
//   npm run sim -- 500 variant=sealed-coups seals=2   Sealed / Costly Coups: deal 2 seals each instead
//   npm run sim -- 500 only=self | only=vs    run just one part
//   npm run sim -- 500 detail         also split claims by action
//
// The Rival Court (variant=rival-court): each game plays a fresh random court unless
// court=classic | court=rivals is given. `only=courts` instead compares courts: classic, all
// rivals, each single rival and random, so each rival can be set against the classic character
// holding the same seat.
import { ACTIONS, ROLES, claimOf, type ActionType, type Role } from "../lib/roles";
import { addBot, applyMove, availableActions, blockOptions, canTarget, createGame, freeForAll, isAlive, legalTargets, notesOn, validTargets, type Game, type Move, type Player } from "../lib/engine";
import { backs, challengeRisk, chooseMove, claimSuspicion, fallbackMove, holdChance, lieProbability, pendingBots, suspicion, trustIn, trustInBlock } from "../lib/bots";
import { isVariantId, type VariantId } from "../lib/variant";
import { refundIfBlocked, takesSpoils } from "../lib/variants/shade";
import { viewFor } from "../lib/view";
import { BOUNTY_RE, charactersNeeded } from "../lib/variants/bounty";
import { hasSealRule, sealsOf } from "../lib/variants/coups";
import { pairBlockOf } from "../lib/variants/twins";
import { CLASSIC_COURT, randomCourt, RIVAL_COURT, SEAT_INFO, SEATS } from "../lib/variants/rivalCourt";
import { rosesAndThorns } from "../lib/variants/roseThorn";
import { courtRoles } from "../lib/rules";
import { legacyMove } from "./legacyBot";


type Brain = (g: Game, p: Player) => Move;

const liveCards = (p: Player) => p.cards.filter((c) => !c.revealed);
const hasRole = (p: Player, r: Role) => liveCards(p).some((c) => c.role === r);

/**
 * Bounty games: would a person watching the seats call this claim? True when it is new to the
 * claimant's "claimed" row and would leave the row naming more characters than face-down cards.
 * Reads only what the client is sent (viewFor), as a human at the table would.
 */
function rowGivesAway(g: Game, me: Player, claimantId: string, roles: Role[]): boolean {
  const seat = viewFor(g, me.id).players.find((p) => p.id === claimantId)!;
  if (!seat.claimed) return false;
  // A claim they have made before is no news; a new one that overflows the row is.
  if (seat.claimed.some((c) => c.roles.join() === roles.join())) return false;
  return charactersNeeded([...seat.claimed, { roles, times: 1 }]) > seat.cards.filter((c) => !c.revealed).length;
}

/**
 * A stand-in for a person: takes a character action most turns, lying about `bluffRate` of the
 * time, and never challenges. Used to see how bots treat honest and dishonest claims alike.
 * With `reads`, it challenges exactly when the claimed row (Bounty games) gives the claimant away.
 */
function probe(bluffRate: number, reads = false): Brain {
  return (g, me) => {
    const ph = g.phase;
    if (ph.type === "action") {
      // Only players it may act against (Rose & Thorn's house rule; everyone alive otherwise).
      const foes = legalTargets(g, me, "coup");
      const target = foes[Math.floor(Math.random() * foes.length)];
      if (availableActions(g, me).includes("coup")) return { type: "action", action: "coup", targetId: target.id };
      const claims = rosesAndThorns(g)
        ? roseClaims(g).filter((a) => me.coins >= ACTIONS[a].cost)
        : availableActions(g, me).filter((a) => ACTIONS[a].claim && !ACTIONS[a].pair && (!ACTIONS[a].needsTarget || validTargets(g, me, a).includes(target)));
      const honest = claims.filter((a) => hasRole(me, ACTIONS[a].claim!));
      const lies = claims.filter((a) => !hasRole(me, ACTIONS[a].claim!));
      const wantLie = Math.random() < bluffRate;
      const pool = wantLie ? lies : honest;
      if (!pool.length) return { type: "action", action: Math.random() < 0.5 ? "income" : "foreignAid" };
      const a = pool[Math.floor(Math.random() * pool.length)];
      if (a === "denounce") {
        // Names a card it has seen if it has one; otherwise a character it does not hold itself.
        const seen = foes.flatMap((f) => notesOn(g, me.id, f.id).map((n) => ({ f, role: n.role })))[0];
        if (seen) return { type: "action", action: a, targetId: seen.f.id, role: seen.role };
        const guesses = courtRoles(g).filter((r) => !hasRole(me, r));
        return { type: "action", action: a, targetId: target.id, role: guesses[Math.floor(Math.random() * guesses.length)] };
      }
      return { type: "action", action: a, ...(ACTIONS[a].needsTarget ? { targetId: target.id } : {}) };
    }
    if (reads && ph.type === "respondAction" && ph.challengeAllowed && ph.awaiting.includes(me.id)) {
      if (rowGivesAway(g, me, ph.act.actorId, [ACTIONS[ph.act.type].claim!])) return { type: "challenge" };
    }
    if (reads && ph.type === "respondBlock" && ph.awaiting.includes(me.id)) {
      if (rowGivesAway(g, me, ph.block.blockerId, ph.block.anyOf ?? [ph.block.role])) return { type: "challenge" };
    }
    if (ph.type === "respondAction") {
      // Blocks with the real card; bluffs a block as often as it bluffs anything else.
      const opts = ph.awaiting.includes(me.id) ? blockOptions(g, me) : [];
      // A pair block (Bulwark) only with the real pair.
      const pair = !!pairBlockOf(g, ph.act.type);
      const real = opts.find((r) => backs(me, r, pair));
      if (pair) return real ? { type: "block", role: real } : { type: "pass" };
      if (real) return { type: "block", role: real };
      if (opts.length && Math.random() < bluffRate) return { type: "block", role: opts[0] };
      return { type: "pass" };
    }
    if (ph.type === "respondBlock") return { type: "pass" };
    return legacyMove(g, me);
  };
}

/** Rose & Thorn: the character actions the probe claims. */
function roseClaims(g: Game): ActionType[] {
  return ["tax", "steal", "consult", "assassinate", "question", ...(g.variant === "rose-thorn-confessor" ? (["denounce"] as ActionType[]) : [])];
}

/** Is `p`'s claim behind `action` a lie (for Rose & Thorn's Pilfer: do they hold the Magnate they deny)? */
function isLie(p: Player, action: ActionType): boolean {
  const c = claimOf(action)!;
  return c.inverted ? hasRole(p, c.role) : !hasRole(p, c.role);
}

/** `npm run sim -- 2000 detail` splits claims by action. */
const DETAIL = process.argv.includes("detail");
const ONLY = process.argv.find((a) => a.startsWith("only="))?.slice(5);
const VARIANT_ARG = process.argv.find((a) => a.startsWith("variant="))?.slice(8);
if (VARIANT_ARG && !isVariantId(VARIANT_ARG)) throw new Error(`Unknown variant ${VARIANT_ARG}`);
const VARIANT: VariantId = ONLY === "courts" ? "rival-court" : ((VARIANT_ARG as VariantId | undefined) ?? "base");
const RT = rosesAndThorns({ variant: VARIANT });

/** `npm run sim -- 800 variant=rose-thorn-confessor price=5` plays with Denounce at another price (for tuning; the rules table is untouched). */
const PRICE = Number(process.argv.find((a) => a.startsWith("price="))?.slice(6));
if (PRICE) (ACTIONS.denounce as { cost: number }).cost = PRICE;
const COURT_ARG = process.argv.find((a) => a.startsWith("court="))?.slice(6);
/** The Rival Court: the court each game plays (undefined: the random one a new lobby starts with). */
const courtFor = (): Role[] | undefined => (COURT_ARG === "classic" ? CLASSIC_COURT : COURT_ARG === "rivals" ? RIVAL_COURT : undefined);

/** Sealed / Costly Coups: `seals=N` deals N Coup seals each instead of the variant's number. */
const SEALS_ARG = process.argv.find((a) => a.startsWith("seals="))?.slice(6);
const SEALS = SEALS_ARG === undefined ? undefined : Number(SEALS_ARG);

type Claim = { made: [number, number]; called: [number, number] };

interface Tally {
  games: number;
  turns: number;
  actions: Record<string, number>;
  /** [truthful, bluffed] claims and how many of each were challenged, by who made them. */
  claims: Record<string, Claim>;
  /** The same for each action and each block, bots only. */
  byAction: Record<string, Claim>;
  deaths: Record<string, number>;
  wins: Record<string, number>;
  seats: Record<string, number>;
  /** Per character: [players dealt it at the start, of whom won, sum of 1/players]. */
  dealt: Record<string, [number, number, number]>;
  stuck: number;
  /** Sealed / Costly Coups: Coups launched with a seal (7) and without (10). */
  coups: [number, number];
  /** Bots' estimate that a claim is a bluff (in tenths) against how often it was: [claims, lies]. */
  calib: [number, number][];
  calibBlock: [number, number][];
  /** How each assassination attempt ended (see `hit` below), and coins taken as spoils. */
  hits: Record<string, number>;
  /** Cards lost, to any cause, while an assassination was being resolved. */
  hitLosses: number;
  spoils: number;
  /** Bots' choice when both a Coup and an Assassinate could finish a target holding 3+ coins. */
  finisher: Record<string, number>;
  /** Bounties paid: how many, and coins out of liars' purses vs from the Treasury. */
  bounties: number;
  bountyFromLiar: number;
  bountyFromTreasury: number;
  /** Bots' own claims: [claims, sum of the call chance they expected, times actually called], by kind. */
  expect: Record<string, [number, number, number]>;
  /** Challenges made, by who made them: [exposed a bluff, called the truth]. */
  calls: Record<string, [number, number]>;
  /** Twins: the same for pair claims (actions and Bulwark), judged by every bot that may challenge. */
  calibPair: [number, number][];
  /** Twins, per pair power: [sum of bots' bluff estimates, judgements, of which bluffs]. */
  pairEst: Record<string, [number, number, number]>;
  /** Twins: how each Ambush and each Bulwark ended; how often a Bulwark could have been claimed. */
  ambush: Record<string, number>;
  bulwark: Record<string, number>;
  /** Twins: bots' bluffed pair claims (actions only) and turns, for the bluff-per-turn rate. */
  pairBluffTurns: number;
  botTurns: number;
  /** Rose & Thorn: the same for Pilfer (a lie = holds a Magnate) and Denounce, and per-game counts. */
  calibPilfer: [number, number][];
  calibDenounce: [number, number][];
  rt: Record<string, number>;
}

const bins = () => Array.from({ length: 10 }, () => [0, 0] as [number, number]);
const newTally = (): Tally => ({ games: 0, turns: 0, actions: {}, claims: {}, deaths: {}, wins: {}, seats: {}, stuck: 0, coups: [0, 0], calib: bins(), calibBlock: bins(), byAction: {}, dealt: {}, hits: {}, hitLosses: 0, spoils: 0, finisher: {}, bounties: 0, bountyFromLiar: 0, bountyFromTreasury: 0, expect: {}, calls: {}, calibPair: bins(), pairEst: {}, ambush: {}, bulwark: {}, pairBluffTurns: 0, botTurns: 0, calibPilfer: bins(), calibDenounce: bins(), rt: {} });
const bump = (o: Record<string, number>, k: string, by = 1) => (o[k] = (o[k] ?? 0) + by);

function play(kinds: string[], brains: Record<string, Brain>, t: Tally, court = courtFor()) {
  const { game: g } = createGame("SIMS", "P0", VARIANT);
  if (court) g.court = [...court];
  for (let i = 1; i < kinds.length; i++) addBot(g);
  // Shuffle seats so no brain always sits first.
  const order = kinds.map((k) => ({ k, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.k);
  g.players.forEach((p, i) => {
    p.isBot = true;
    p.persona ??= { nerve: Math.random() * 1.6 - 0.8, doubt: Math.random() * 1.6 - 0.8 };
    p.name = `${order[i]}${i}`;
  });
  const kindOf = new Map(g.players.map((p, i) => [p.id, order[i]]));
  applyMove(g, g.hostId, { type: "start" });
  if (SEALS !== undefined && hasSealRule(g)) for (const p of g.players) p.seals = SEALS;
  for (const k of order) bump(t.seats, k);
  const startHands = new Map(g.players.map((p) => [p.id, new Set(p.cards.map((c) => c.role))]));

  let open: { by: string; act: string; lie: number; expect?: string } | null = null;
  // The assassination in progress: its target, and the log and card losses when it began.
  let hit: { targetId: string; logFrom: number; kills: number; lost: number } | null = null;
  const allLost = () => Object.values(t.deaths).reduce((a, b) => a + b, 0);
  const closeHit = () => {
    if (!hit) return;
    const text = g.log.filter((e) => e.id > hit!.logFrom).map((e) => e.text).join("\n");
    const killed = (t.deaths.assassinate ?? 0) > hit.kills;
    const target = g.players.find((x) => x.id === hit!.targetId)!;
    const then = killed ? "kill" : /block stands/.test(text) ? "blocked" : !isAlive(target) ? "target exiled by the challenge" : "nothing";
    let end: string;
    if (/cannot prove the Shade/.test(text)) end = "Shade caught bluffing";
    else if (/reveals Shade and wins/.test(text)) end = `Shade proven, challenger loses, then ${then}`;
    else if (/block stands/.test(text)) end = refundIfBlocked(g, "assassinate") ? "blocked (refund)" : "blocked";
    else if (/cannot prove the Warden/.test(text)) end = `Warden bluff caught, then ${then}`;
    else end = then;
    bump(t.hits, end);
    t.hitLosses += allLost() - hit.lost;
    hit = null;
  };
  /** Twins: the Ambush or Bulwark whose ending is still to be told. */
  let pending: { kind: "ambush" | "bulwark"; lie: number } | null = null;
  const settle = (how: string) => {
    if (pending) bump(t[pending.kind], how);
    pending = null;
  };
  // Rose & Thorn: the Denounce on the table until it resolves, and the turn in progress (who,
  // what, and their purse before it) for the economy figures.
  let den: { seen: boolean; prior: number; belief: number; targetKind: string } | null = null;
  let turn: { id: string; action: ActionType; coins: number } | null = null;
  const ECON: ActionType[] = ["income", "foreignAid", "tax", "steal", "pilfer", "question"];
  const closeTurn = () => {
    if (!turn) return;
    const who = g.players.find((x) => x.id === turn!.id)!;
    if (ECON.includes(turn.action) && isAlive(who)) {
      bump(t.rt, "econTurns");
      bump(t.rt, "econCoins", who.coins - turn.coins);
    }
    turn = null;
  };
  let steps = 0;
  while (g.phase.type !== "ended") {
    const p = pendingBots(g)[0];
    if (!p || ++steps > 5000) {
      t.stuck++;
      return;
    }
    const ph = g.phase;
    const kind = kindOf.get(p.id)!;
    let move: Move;
    try {
      move = brains[kind](g, p);
    } catch {
      move = fallbackMove(g, p);
    }
    if (ph.type === "action" && kind === "bot" && move.type === "action" && (move.action === "coup" || move.action === "assassinate")) {
      const target = g.players.find((x) => x.id === (move as { targetId?: string }).targetId);
      if (target && p.coins >= ACTIONS.coup.cost && p.coins < 10 && liveCards(target).length === 1 && target.coins >= 3)
        bump(t.finisher, move.action);
    }
    if (ph.type === "action" && move.type === "action" && move.action === "coup") t.coups[sealsOf(p) > 0 ? 0 : 1]++;
    const lostBefore = g.players.map((x) => x.cards.filter((c) => c.revealed).length);
    const poisonedBefore = new Set(Object.keys(g.poison ?? {}));
    // What the responding bots make of a claim, against the truth of it.
    if (ph.type === "respondAction" && ph.challengeAllowed && ph.awaiting.includes(p.id) && kind === "bot") {
      const actor = g.players.find((x) => x.id === ph.act.actorId)!;
      const info = ACTIONS[ph.act.type];
      const role = info.claim ?? claimOf(ph.act.type)!.role;
      const est = info.pair ? suspicion(g, p, actor, role, trustIn(g, ph.act), true) : claimSuspicion(g, p, ph.act);
      const b = (info.pair ? t.calibPair : ph.act.type === "pilfer" ? t.calibPilfer : ph.act.type === "denounce" ? t.calibDenounce : t.calib)[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (info.pair ? !backs(actor, role, true) : isLie(actor, ph.act.type)) b[1]++;
      if (info.pair) {
        const e = (t.pairEst[ph.act.type] ??= [0, 0, 0]);
        e[0] += est;
        e[1]++;
        if (!backs(actor, role, true)) e[2]++;
      }
    }
    if (RT && ph.type === "action") {
      closeTurn();
      bump(t.rt, "turns");
      if (freeForAll(g)) bump(t.rt, "ffaTurns");
      if (move.type === "action") turn = { id: p.id, action: move.action, coins: p.coins };
      const m = move;
      if (m.type === "action" && m.action === "denounce" && m.targetId && m.role) {
        const target = g.players.find((x) => x.id === m.targetId)!;
        const seen = notesOn(g, p.id, target.id).some((n) => n.role === m.role);
        den = { seen, prior: 1 - lieProbability(g, p, target, m.role), belief: holdChance(g, p, target, m.role), targetKind: kindOf.get(target.id)! };
      }
    }
    if (ph.type === "examine" && move.type === "examine") bump(t.rt, move.swap ? "questionSwap" : "questionLeave");
    if (ph.type === "respondBlock" && (ph.act.actorId === p.id || ph.block.pair) && kind === "bot") {
      const blocker = g.players.find((x) => x.id === ph.block.blockerId)!;
      const roles = ph.block.anyOf ?? [ph.block.role];
      const est = suspicion(g, p, blocker, roles, trustInBlock(g, ph.act, blocker), ph.block.pair);
      const b = (ph.block.pair ? t.calibPair : t.calibBlock)[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (!roles.some((r) => backs(blocker, r, ph.block.pair))) b[1]++;
      if (ph.block.pair) {
        const e = (t.pairEst.bulwark ??= [0, 0, 0]);
        e[0] += est;
        e[1]++;
        if (!roles.some((r) => backs(blocker, r, true))) e[2]++;
      }
    }
    // Twins: a Coup aimed at a player who may claim Bulwark.
    if (ph.type === "respondAction" && pairBlockOf(g, ph.act.type) && ph.awaiting.includes(p.id)) {
      bump(t.bulwark, "offered");
      if (backs(p, "warden", true)) bump(t.bulwark, "offered with a real pair");
      if (move.type === "pass") bump(t.bulwark, "declined");
    }
    const blockRoles = ph.type === "respondAction" ? blockOptions(g, p) : [];
    // What a bot expects the table to do about its own claim (see challengeRisk).
    let expectKey: string | undefined;
    if (kind === "bot" && move.type === "action" && ACTIONS[move.action].claim) {
      const claim = ACTIONS[move.action].claim!;
      expectKey = `action ${hasRole(p, claim) ? "honest" : "bluff"}`;
      const e = (t.expect[expectKey] ??= [0, 0, 0]);
      e[0]++;
      e[1] += challengeRisk(g, p, claim);
    } else if (kind === "bot" && move.type === "block" && ph.type === "respondAction") {
      expectKey = `block ${blockRoles.some((r) => hasRole(p, r)) ? "honest" : "bluff"}`;
      const e = (t.expect[expectKey] ??= [0, 0, 0]);
      e[0]++;
      e[1] += Math.min(...blockRoles.map((r) => challengeRisk(g, p, r, ph.act)));
    }
    const seqBefore = g.logSeq;
    const logBefore = g.logSeq;
    try {
      applyMove(g, p.id, move);
    } catch {
      move = fallbackMove(g, p);
      applyMove(g, p.id, move);
    }
    for (const e of g.log) {
      if (e.id <= seqBefore) continue;
      const m = BOUNTY_RE.exec(e.text);
      if (!m) continue;
      const total = Number(m[1]);
      const fromLiar = m[2] !== undefined ? Number(m[2]) : m[3] ? 0 : total;
      t.bounties++;
      t.bountyFromLiar += fromLiar;
      t.bountyFromTreasury += total - fromLiar;
    }
    if (den) {
      const fresh = g.log.filter((e) => e.id > logBefore).map((e) => e.text);
      if (fresh.some((x) => / denounces .* as a /.test(x))) {
        const hit = !fresh.some((x) => / is no /.test(x));
        const k = den.seen ? "denSeen" : "denRead";
        bump(t.rt, k);
        if (hit) bump(t.rt, `${k}Hit`);
        else bump(t.rt, "denMissCoins", ACTIONS.denounce.cost);
        if (!den.seen) {
          bump(t.rt, "denReadPrior", den.prior);
          bump(t.rt, "denReadBelief", den.belief);
        }
        bump(t.rt, `denAt:${den.targetKind}`);
        if (hit) bump(t.rt, `denAtHit:${den.targetKind}`);
        den = null;
      } else if ((g.phase.type as string) === "action" || (g.phase.type as string) === "ended") {
        // Caught bluffing, or the target was gone before it resolved.
        den = null;
      }
    }
    let lost = 0;
    g.players.forEach((x, i) => {
      const n = x.cards.filter((c) => c.revealed).length - lostBefore[i];
      if (n <= 0) return;
      // The Rival Court: poison that took hold at the start of this player's turn.
      if (poisonedBefore.has(x.id) && !(g.poison && x.id in g.poison)) {
        bump(t.deaths, "poison");
        lost += n - 1;
      } else lost += n;
    });
    if (lost > 0) {
      const actType = "act" in ph ? ph.act.type : ph.type === "loseInfluence" && "act" in ph.next ? ph.next.act.type : "coup";
      let first: string;
      if (move.type === "challenge") first = "challenge";
      else if (ph.type === "action") first = move.type === "action" ? move.action : "coup";
      else if (ph.type === "challengeDefense") first = "challenge";
      else if (ph.type === "antidote") first = "poison";
      else if (ph.type === "loseInfluence")
        first = /challenge/.test(ph.reason)
          ? "challenge"
          : /poison|antidote/i.test(ph.reason)
            ? "poison"
            : /Coup/.test(ph.reason)
              ? "coup"
              : /ambushed/.test(ph.reason)
                ? "ambush"
                : "assassinate";
      else first = actType;
      bump(t.deaths, first);
      if (lost > 1) bump(t.deaths, actType, lost - 1);
    }

    for (const e of g.log) {
      const m = e.id > logBefore ? /takes (\d+) coins? from .*'s purse/.exec(e.text) : null;
      if (m) t.spoils += Number(m[1]);
    }
    const after = (g.phase as { type: string }).type;
    if (after === "action" || after === "ended") closeHit();
    if (move.type === "action" && move.action === "assassinate" && after !== "action") {
      const target = g.players.find((x) => x.id === (move as { targetId?: string }).targetId)!;
      hit = { targetId: target.id, logFrom: logBefore, kills: t.deaths.assassinate ?? 0, lost: allLost() - lost };
    }

    if (move.type === "action") {
      settle("stood");
      t.turns++;
      if (kind === "bot") t.botTurns++;
      bump(t.actions, `${kind}:${move.action}`);
      bump(t.rt, move.action);
      if (ACTIONS[move.action].toAlms) bump(t.rt, "almsIn", ACTIONS[move.action].cost);
      const { pair } = ACTIONS[move.action];
      const claim = claimOf(move.action);
      open = null;
      if (claim) {
        const lie = (pair ? !backs(p, claim.role, true) : isLie(p, move.action)) ? 1 : 0;
        // Rose & Thorn's Pilfer and Denounce are always reported on their own lines.
        const key = pair ? `${kind} pair ${move.action}` : DETAIL || move.action === "pilfer" || move.action === "denounce" ? `${kind} ${move.action}` : `${kind} action`;
        const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
        c.made[lie]++;
        open = { by: key, act: move.action, lie, expect: expectKey };
        if (kind === "bot") (t.byAction[move.action] ??= { made: [0, 0], called: [0, 0] }).made[lie]++;
        if (pair && lie && kind === "bot") t.pairBluffTurns++;
        if (move.action === "ambush") pending = { kind: "ambush", lie };
      }
    } else if (move.type === "block") {
      const pair = ph.type === "respondAction" && !!pairBlockOf(g, ph.act.type);
      const lie = blockRoles.some((r) => backs(p, r, pair)) ? 0 : 1;
      const blocked = ph.type === "respondAction" ? ph.act.type : "?";
      const last = liveCards(p).length === 1 && blocked === "assassinate" ? " (last card)" : "";
      const key = pair ? `${kind} pair bulwark` : DETAIL && ph.type === "respondAction" ? `${kind} block ${blocked}${last}` : `${kind} block`;
      const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
      c.made[lie]++;
      open = { by: key, act: `block ${blocked}`, lie, expect: expectKey };
      if (kind === "bot") (t.byAction[`block ${blocked}`] ??= { made: [0, 0], called: [0, 0] }).made[lie]++;
      if (pair) pending = { kind: "bulwark", lie };
    } else if (move.type === "challenge" && open) {
      t.claims[open.by].called[open.lie]++;
      if (t.byAction[open.act]) t.byAction[open.act].called[open.lie]++;
      if (open.expect) t.expect[open.expect][2]++;
      (t.calls[kind] ??= [0, 0])[open.lie ? 0 : 1]++;
      if (pending) settle(pending.lie ? "challenged, bluff caught" : "challenged, proven");
      open = null;
    }
  }
  closeHit();
  settle("stood");
  closeTurn();
  t.games++;
  const winnerId = (g.phase as { winnerId: string }).winnerId;
  bump(t.wins, kindOf.get(winnerId)!);
  for (const [id, hand] of startHands) {
    for (const r of hand) {
      const d = (t.dealt[r] ??= [0, 0, 0]);
      d[0]++;
      if (id === winnerId) d[1]++;
      d[2] += 1 / g.players.length;
    }
  }
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");
const pct0 = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "-");

/** Rose & Thorn: houses, the Alms box and the Confessor. */
function reportRoseThorn(t: Tally) {
  const line = (b: [number, number][]) => b.map((x, i) => (x[0] > 10 ? `${i * 10}s:${pct(x[1], x[0])}(${x[0]})` : "")).filter(Boolean).join("  ");
  if (t.calibPilfer.some((b) => b[0])) console.log(`  ...for Pilfer (lie = holds a Magnate): ${line(t.calibPilfer)}`);
  if (t.calibDenounce.some((b) => b[0])) console.log(`  ...for Denounce (lie = no Confessor):  ${line(t.calibDenounce)}`);
  const r = t.rt;
  const per = (k: string) => ((r[k] ?? 0) / Math.max(1, t.games)).toFixed(2);
  const asked = (r.questionSwap ?? 0) + (r.questionLeave ?? 0);
  console.log(
    `  rose & thorn per game: defect ${per("defect")}, sway ${per("sway")}, coins into Alms ${per("almsIn")}, pilfer ${per("pilfer")}; ` +
      `free-for-all ${pct(r.ffaTurns ?? 0, r.turns ?? 0)} of turns`,
  );
  const allActs = Object.values(t.actions).reduce((a, b) => a + b, 0);
  const confessor = (r.question ?? 0) + (r.consult ?? 0) + (r.denounce ?? 0);
  console.log(
    `  confessor per game: question ${per("question")} (forced swap ${pct(r.questionSwap ?? 0, asked)} of looks), consult ${per("consult")}, ` +
      `denounce ${per("denounce")}; share of all actions ${pct(confessor, allActs)}`,
  );
  const seen = r.denSeen ?? 0;
  const read = r.denRead ?? 0;
  if (seen + read) {
    const hits = (r.denSeenHit ?? 0) + (r.denReadHit ?? 0);
    console.log(
      `  denounce resolved ${seen + read}: hit ${pct(hits, seen + read)}; named a card it had seen ${seen} (hit ${pct(r.denSeenHit ?? 0, seen)}), ` +
        `named on a read ${read} (hit ${pct(r.denReadHit ?? 0, read)}; card counting alone said ${pct(r.denReadPrior ?? 0, read)}, its belief ${pct(r.denReadBelief ?? 0, read)}); ` +
        `coins lost on misses ${per("denMissCoins")}/game`,
    );
    const kinds = Object.keys(r).filter((k) => k.startsWith("denAt:")).map((k) => k.slice(6));
    console.log(`  denounce aimed at: ${kinds.map((k) => `${k} ${r[`denAt:${k}`]} (hit ${pct(r[`denAtHit:${k}`] ?? 0, r[`denAt:${k}`])})`).join(", ")}`);
  }
  if (r.econTurns && read + seen) {
    // What a card removed costs, in coins and in turns (turns spent earning the coins included).
    const rate = (r.econCoins ?? 0) / r.econTurns;
    const readHit = (r.denReadHit ?? 0) / Math.max(1, read);
    const cost = ACTIONS.denounce.cost;
    const turns = (coins: number, acts: number) => (acts + coins / rate).toFixed(2);
    console.log(
      `  per card removed (economy ${rate.toFixed(2)} coins/turn): coup 7 coins, ${turns(7, 1)} turns; ` +
        `question then denounce the seen card ${cost - 1} coins, ${turns(cost - 1, 2)} turns; ` +
        (readHit ? `denounce on a read ${(cost / readHit).toFixed(1)} coins, ${turns(cost / readHit, 1 / readHit)} turns` : ""),
    );
  }
}

function report(title: string, t: Tally) {
  console.log(`\n== ${title}${VARIANT ? ` [${VARIANT}]` : ""} ==  ${t.games} games, ${(t.turns / Math.max(1, t.games)).toFixed(1)} turns/game${t.stuck ? `, ${t.stuck} STUCK` : ""}`);
  for (const [who, c] of Object.entries(t.claims).sort()) {
    const total = c.made[0] + c.made[1];
    console.log(
      `  ${who.padEnd(24)} claims ${String(total).padStart(6)}  bluffs ${pct(c.made[1], total).padStart(6)}   called when bluffing ${pct(c.called[1], c.made[1]).padStart(6)}   called when honest ${pct(c.called[0], c.made[0]).padStart(6)}`,
    );
  }
  const calls = Object.entries(t.calls).sort();
  if (calls.length)
    console.log(`  challenges made: ${calls.map(([k, [right, wrong]]) => `${k} ${((right + wrong) / t.games).toFixed(2)}/game, ${pct(right, right + wrong)} right`).join("   ")}`);
  const exp = Object.entries(t.expect).sort();
  if (exp.length)
    console.log(`  bots' own claims, expected vs actual call rate: ${exp.map(([k, [n, sum, hit]]) => `${k} ${pct(sum, n)} vs ${pct(hit, n)}`).join("   ")}`);
  if (t.bounties)
    console.log(
      `  bounties: ${(t.bounties / t.games).toFixed(2)}/game, ${t.bountyFromLiar + t.bountyFromTreasury} coins: ${pct(t.bountyFromLiar, t.bountyFromLiar + t.bountyFromTreasury)} from liars, ${pct(t.bountyFromTreasury, t.bountyFromLiar + t.bountyFromTreasury)} from the Treasury`,
    );
  const deaths = Object.values(t.deaths).reduce((a, b) => a + b, 0);
  console.log(`  cards lost to: ${Object.entries(t.deaths).map(([k, v]) => `${k} ${pct(v, deaths)}`).join(", ")}`);
  if (hasSealRule({ variant: VARIANT })) {
    const g1 = Math.max(1, t.games);
    console.log(`  coups/game ${((t.coups[0] + t.coups[1]) / g1).toFixed(2)} (sealed at 7: ${(t.coups[0] / g1).toFixed(2)}, unsealed at 10: ${(t.coups[1] / g1).toFixed(2)})`);
  }
  if (t.calib.some((b) => b[0]))
    console.log(`  bots' bluff estimate vs truth: ${t.calib.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  if (t.calibBlock.some((b) => b[0]))
    console.log(`  ...for blocks of their own action:  ${t.calibBlock.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  const hits = Object.values(t.hits).reduce((a, b) => a + b, 0);
  if (hits)
    console.log(`  assassinations: ${hits} (${(hits / t.games).toFixed(2)}/game): ${Object.entries(t.hits).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, hits)}`).join(", ")}`);
  if (hits) console.log(`  cards lost while an assassination was resolved, to any cause (kill, or a challenge over it): ${pct(t.hitLosses, deaths)}`);
  if (takesSpoils({ variant: VARIANT }, "assassinate")) console.log(`  spoils taken: ${(t.spoils / Math.max(1, t.games)).toFixed(2)} coins/game`);
  const fin = (t.finisher.coup ?? 0) + (t.finisher.assassinate ?? 0);
  if (fin) console.log(`  finishing a last-card target with 3+ coins, able to afford either: assassinate ${pct(t.finisher.assassinate ?? 0, fin)} of ${fin}`);
  reportPairs(t);
  if (RT) reportRoseThorn(t);
  const kinds = Object.keys(t.seats);
  if (kinds.length > 1)
    console.log(`  wins per seat: ${kinds.map((k) => `${k} ${pct(t.wins[k] ?? 0, t.seats[k])}`).join(", ")}  (even = ${pct(1, Object.values(t.seats).reduce((a, b) => a + b, 0) / t.games)})`);
  const acts: Record<string, Record<string, number>> = {};
  for (const [k, v] of Object.entries(t.actions)) {
    const [kind, a] = k.split(":");
    (acts[kind] ??= {})[a] = v;
  }
  for (const [kind, a] of Object.entries(acts)) {
    const sum = Object.values(a).reduce((x, y) => x + y, 0);
    console.log(`  ${kind} actions: ${Object.entries(a).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${pct(v, sum)}`).join(", ")}`);
  }
}

/** Twins: how pair claims went. Prints nothing when none were made. */
function reportPairs(t: Tally) {
  if (t.calibPair.some((b) => b[0]))
    console.log(`  ...for pair claims (any bot that may call): ${t.calibPair.map((b, i) => (b[0] > 10 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  if (Object.keys(t.pairEst).length)
    console.log(
      `  ...mean bluff estimate vs truth, by power: ${Object.entries(t.pairEst)
        .sort()
        .map(([k, [sum, n, lies]]) => `${k} ${pct(sum, n)} vs ${pct(lies, n)} (${n})`)
        .join(", ")}`,
    );
  const pairRows = Object.entries(t.claims).filter(([k]) => k.includes(" pair "));
  if (pairRows.length) {
    const per = (n: number) => (n / Math.max(1, t.games)).toFixed(2);
    let all = 0;
    let lies = 0;
    const parts: string[] = [];
    for (const [k, c] of pairRows.sort()) {
      const made = c.made[0] + c.made[1];
      all += made;
      lies += c.made[1];
      parts.push(`${k.split(" ").pop()} ${per(c.made[0])}+${per(c.made[1])}`);
    }
    console.log(`  pair claims per game: ${per(all)} (${per(all - lies)} true + ${per(lies)} bluff)  by power, true+bluff: ${parts.join(", ")}`);
    if (t.botTurns) console.log(`  bots' bluffed pair actions: ${pct(t.pairBluffTurns, t.botTurns)} of their turns`);
  }
  const outcome = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(", ");
  if (Object.keys(t.ambush).length) console.log(`  Ambush outcomes: ${outcome(t.ambush)}`);
  if (Object.keys(t.bulwark).length) console.log(`  Bulwark: ${outcome(t.bulwark)}`);
}

const N = Number(process.argv[2]) || 2000;
const brains: Record<string, Brain> = {
  bot: chooseMove,
  old: legacyMove,
  human30: probe(0.3),
  human60: probe(0.6),
  honest: probe(0),
  // human30, but challenging whenever a seat's claimed row (Bounty games) gives the claimant away.
  reader30: probe(0.3, true),
};
if (VARIANT !== "base") console.log(`Variant: ${VARIANT}${COURT_ARG ? `, ${COURT_ARG} court` : ""}${SEALS !== undefined && hasSealRule({ variant: VARIANT }) ? `, ${SEALS} Coup seals each` : ""}`);

const mode = VARIANT === "base" ? "" : ` (${VARIANT}${COURT_ARG ? `, ${COURT_ARG} court` : ""})`;

if (ONLY !== "courts") {
  for (const n of ONLY === "vs" ? [] : [2, 3, 4, 6]) {
    const t = newTally();
    for (let i = 0; i < N; i++) play(Array(n).fill("bot"), brains, t);
    report(`${n} bots${mode}`, t);
  }
  for (const n of ONLY === "self" ? [] : [2, 4]) {
    const t = newTally();
    for (let i = 0; i < N; i++) play(["bot", ...Array(n - 1).fill("old")], brains, t);
    report(`1 new bot vs ${n - 1} old bot${n > 2 ? "s" : ""}${mode}`, t);
  }
  for (const who of ONLY === "self" ? [] : ["honest", "human30", ...(VARIANT === "bounty" ? ["reader30"] : []), "human60"]) {
    for (const n of [2, 4]) {
      const t = newTally();
      for (let i = 0; i < N; i++) play([who, ...Array(n - 1).fill("bot")], brains, t);
      report(`${who} vs ${n - 1} bot${n > 2 ? "s" : ""}${mode}`, t);
    }
  }
}

// ---------------------------------------------------------------- The Rival Court: court by court

/** Classic court with one seat given to its rival. */
const single = (rival: Role): Role[] => SEATS.map((s) => (SEAT_INFO[s].rival === rival ? rival : SEAT_INFO[s].classic));

/** Each character's own action (the Castellan's is its Ransom, a block of a Coup). */
const SIGNATURE: Partial<Record<Role, string>> = {
  magnate: "tax",
  shade: "assassinate",
  warden: "block assassinate",
  corsair: "steal",
  envoy: "exchange",
  usurer: "collect",
  poisoner: "poison",
  castellan: "block coup",
  brigand: "waylay",
  changeling: "masquerade",
};
const sigLabel = (s: string) => s.replace("block coup", "ransom");

if (ONLY === "courts") {
  const COURTS: { name: string; court: () => Role[]; rivals: Role[] }[] = [
    { name: "Classic", court: () => CLASSIC_COURT, rivals: [] },
    { name: "Rivals", court: () => RIVAL_COURT, rivals: RIVAL_COURT },
    ...RIVAL_COURT.map((r) => ({ name: `+${ROLES[r].name}`, court: () => single(r), rivals: [r] })),
    { name: "Random", court: randomCourt, rivals: [] },
  ];
  const SIZES = [2, 3, 4, 6];
  const results: Record<string, Record<number, Tally>> = {};
  const start = Date.now();
  for (const c of COURTS) {
    results[c.name] = {};
    for (const n of SIZES) {
      const t = newTally();
      for (let i = 0; i < N; i++) play(Array(n).fill("bot"), brains, t, c.court());
      results[c.name][n] = t;
    }
  }

  console.log(`\n== Bots only, by court (${N} games each; ${((Date.now() - start) / 1000).toFixed(0)}s) ==`);
  console.log("  bluffs/called/honest: action claims that are bluffs, bluffs called, honest claims called. blk: the same for blocks.");
  console.log(
    `${"court".padEnd(11)} ${"bots".padStart(4)} ${"turns".padStart(6)} ${"vs classic".padStart(10)}  ${"bluffs".padStart(6)} ${"called".padStart(6)} ${"honest".padStart(6)}  ${"blk bluff".padStart(9)} ${"called".padStart(6)}   lost to: ${"coup".padStart(5)} ${"chall".padStart(5)} ${"assn".padStart(5)} ${"poison".padStart(6)}  ${"stuck".padStart(5)}  signature action share`,
  );
  for (const c of COURTS) {
    for (const n of SIZES) {
      const t = results[c.name][n];
      const base = results.Classic[n];
      const tpg = t.turns / Math.max(1, t.games);
      const btpg = base.turns / Math.max(1, base.games);
      const act = t.claims["bot action"] ?? { made: [0, 0], called: [0, 0] };
      const blk = t.claims["bot block"] ?? { made: [0, 0], called: [0, 0] };
      const deaths = Object.values(t.deaths).reduce((a, b) => a + b, 0);
      const actions = Object.values(t.actions).reduce((a, b) => a + b, 0);
      const share = (r: Role) => {
        const sig = SIGNATURE[r]!;
        const v = sig.startsWith("block") ? (t.byAction[sig]?.made[0] ?? 0) + (t.byAction[sig]?.made[1] ?? 0) : (t.actions[`bot:${sig}`] ?? 0);
        return `${sigLabel(sig)} ${pct0(v, actions)}`;
      };
      const courtMasq = c.rivals.includes("changeling") ? `, masqueradeCourt ${pct0(t.actions["bot:masqueradeCourt"] ?? 0, actions)}` : "";
      const shares = c.name === "Random" ? "" : c.name === "Classic" ? CLASSIC_COURT.map(share).join(", ") : c.rivals.map(share).join(", ") + courtMasq;
      console.log(
        `${c.name.padEnd(11)} ${String(n).padStart(4)} ${tpg.toFixed(1).padStart(6)} ${(c.name === "Classic" ? "" : `${tpg >= btpg ? "+" : ""}${Math.round((100 * (tpg - btpg)) / btpg)}%`).padStart(10)}  ${pct0(act.made[1], act.made[0] + act.made[1]).padStart(6)} ${pct0(act.called[1], act.made[1]).padStart(6)} ${pct0(act.called[0], act.made[0]).padStart(6)}  ${pct0(blk.made[1], blk.made[0] + blk.made[1]).padStart(9)} ${pct0(blk.called[1], blk.made[1]).padStart(6)}            ${pct0(t.deaths.coup ?? 0, deaths).padStart(5)} ${pct0(t.deaths.challenge ?? 0, deaths).padStart(5)} ${pct0(t.deaths.assassinate ?? 0, deaths).padStart(5)} ${pct0(t.deaths.poison ?? 0, deaths).padStart(6)}  ${String(t.stuck).padStart(5)}  ${shares}`,
      );
    }
  }

  // Each rival's claim, and the classic one in the same seat, across every table size.
  console.log(`\n== Each seat's claims, all table sizes (single-rival courts vs Classic) ==`);
  console.log(`  ${"claim".padEnd(26)} ${"made".padStart(7)} ${"share".padStart(6)} ${"bluffs".padStart(7)} ${"called".padStart(7)} ${"honest".padStart(7)}`);
  const claimRow = (label: string, court: string, key: string) => {
    let made = [0, 0];
    let called = [0, 0];
    let actions = 0;
    for (const n of SIZES) {
      const t = results[court][n];
      const c = t.byAction[key];
      actions += Object.values(t.actions).reduce((a, b) => a + b, 0);
      if (!c) continue;
      made = [made[0] + c.made[0], made[1] + c.made[1]];
      called = [called[0] + c.called[0], called[1] + c.called[1]];
    }
    const total = made[0] + made[1];
    console.log(
      `  ${label.padEnd(26)} ${String(total).padStart(7)} ${pct0(total, actions).padStart(6)} ${pct0(made[1], total).padStart(7)} ${pct0(called[1], made[1]).padStart(7)} ${pct0(called[0], made[0]).padStart(7)}`,
    );
  };
  for (const s of SEATS) {
    const { classic, rival } = SEAT_INFO[s];
    claimRow(`${ROLES[classic].name} (${SIGNATURE[classic]})`, "Classic", SIGNATURE[classic]!);
    claimRow(`${ROLES[rival].name} (${sigLabel(SIGNATURE[rival]!)})`, `+${ROLES[rival].name}`, SIGNATURE[rival]!);
    if (s === "shield") claimRow(`Castellan (block assn)`, `+Castellan`, "block assassinate");
    if (s === "blade") claimRow(`Warden (block poison)`, `+Poisoner`, "block poison");
    if (s === "whisper") claimRow(`Changeling (with the Court)`, `+Changeling`, "masqueradeCourt");
  }

  // Does being dealt a character help? Random courts mix every pairing.
  console.log(`\n== Win rate of players dealt each character at the start, Random courts (fair = 1.00) ==`);
  console.log(`  ${"character".padEnd(11)} ${SIZES.map((n) => `${n} bots`.padStart(13)).join("")}`);
  for (const r of [...CLASSIC_COURT, ...RIVAL_COURT]) {
    const cells = SIZES.map((n) => {
      const d = results.Random[n].dealt[r];
      return d ? `${(d[1] / d[2]).toFixed(2)} (${d[0]})`.padStart(13) : "-".padStart(13);
    });
    console.log(`  ${ROLES[r].name.padEnd(11)} ${cells.join("")}`);
  }

  console.log(`\n== ...and in its own court: each classic in Classic, each rival in its single-rival court ==`);
  console.log(`  ${"character".padEnd(11)} ${SIZES.map((n) => `${n} bots`.padStart(13)).join("")}`);
  for (const s of SEATS) {
    for (const [r, court] of [
      [SEAT_INFO[s].classic, "Classic"],
      [SEAT_INFO[s].rival, `+${ROLES[SEAT_INFO[s].rival].name}`],
    ] as const) {
      const cells = SIZES.map((n) => {
        const d = results[court][n].dealt[r];
        return d ? `${(d[1] / d[2]).toFixed(2)} (${d[0]})`.padStart(13) : "-".padStart(13);
      });
      console.log(`  ${ROLES[r].name.padEnd(11)} ${cells.join("")}`);
    }
  }

  if (DETAIL) for (const c of COURTS) for (const n of SIZES) report(`${c.name} court, ${n} bots`, results[c.name][n]);
}
