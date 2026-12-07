// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim            2000 games per table size
//   npm run sim -- 500     500 games per table size
//   npm run sim -- 300 variant=twins     every table plays that variant (lib/variant.ts)
//   npm run sim -- 500 variant=sharper-shade   every table plays that rule set (lib/variant.ts)
import { ACTIONS, type ActionType, type Role } from "../lib/roles";
import { addBot, applyMove, availableActions, createGame, isAlive, type Game, type Move, type Player } from "../lib/engine";
import { backs, challengeRisk, chooseMove, fallbackMove, pendingBots, suspicion, trustIn, trustInBlock } from "../lib/bots";
import { isVariantId, type VariantId } from "../lib/variant";
import { refundIfBlocked, takesSpoils } from "../lib/variants/shade";
import { viewFor } from "../lib/view";
import { BOUNTY_RE, charactersNeeded } from "../lib/variants/bounty";
//   npm run sim -- 500 variant=sealed-coups seals=2   Sealed / Costly Coups: deal 2 seals each instead
import { blockersOf, blockScope, costOf } from "../lib/rules";
import { hasSealRule, sealsOf } from "../lib/variants/coups";
import { pairBlockOf } from "../lib/variants/twins";
import { legacyMove } from "./legacyBot";

const VARIANT_ARG = process.argv.find((a) => a.startsWith("variant="))?.slice(8) ?? "base";
if (!isVariantId(VARIANT_ARG)) throw new Error(`Unknown variant: ${VARIANT_ARG}`);
const VARIANT: VariantId = VARIANT_ARG;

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
      const foes = g.players.filter((p) => p.id !== me.id && isAlive(p));
      const target = foes[Math.floor(Math.random() * foes.length)];
      if (availableActions(g, me).includes("coup")) return { type: "action", action: "coup", targetId: target.id };
      const claims = (["tax", "steal", "exchange", "assassinate"] as ActionType[]).filter((a) => me.coins >= costOf(g, a, me));
      const honest = claims.filter((a) => hasRole(me, ACTIONS[a].claim!));
      const lies = claims.filter((a) => !hasRole(me, ACTIONS[a].claim!));
      const wantLie = Math.random() < bluffRate;
      const pool = wantLie ? lies : honest;
      if (!pool.length) return { type: "action", action: Math.random() < 0.5 ? "income" : "foreignAid" };
      const a = pool[Math.floor(Math.random() * pool.length)];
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
      const opts = ph.awaiting.includes(me.id) ? blocksFor(g, me) : [];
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

function blocksFor(g: Game, me: Player): Role[] {
  const ph = g.phase;
  if (ph.type !== "respondAction") return [];
  const scope = blockScope(g, ph.act.type);
  const pairOk = !pairBlockOf(g, ph.act.type) || liveCards(me).length >= 2;
  if (scope === "anyone") return blockersOf(g, ph.act.type);
  if (scope === "target" && ph.act.targetId === me.id && pairOk) return blockersOf(g, ph.act.type);
  return [];
}

/** `npm run sim -- 2000 detail` splits claims by action. */
const DETAIL = process.argv.includes("detail");
const ONLY = process.argv.find((a) => a.startsWith("only="))?.slice(5);
/** Sealed / Costly Coups: `seals=N` deals N Coup seals each instead of the variant's number. */
const SEALS_ARG = process.argv.find((a) => a.startsWith("seals="))?.slice(6);
const SEALS = SEALS_ARG === undefined ? undefined : Number(SEALS_ARG);

interface Tally {
  games: number;
  turns: number;
  actions: Record<string, number>;
  /** [truthful, bluffed] claims and how many of each were challenged, by who made them. */
  claims: Record<string, { made: [number, number]; called: [number, number] }>;
  deaths: Record<string, number>;
  wins: Record<string, number>;
  seats: Record<string, number>;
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
}

const bins = () => Array.from({ length: 10 }, () => [0, 0] as [number, number]);
const newTally = (): Tally => ({ games: 0, turns: 0, actions: {}, claims: {}, deaths: {}, wins: {}, seats: {}, stuck: 0, coups: [0, 0], calib: bins(), calibBlock: bins(), hits: {}, hitLosses: 0, spoils: 0, finisher: {}, bounties: 0, bountyFromLiar: 0, bountyFromTreasury: 0, expect: {}, calls: {}, calibPair: bins(), pairEst: {}, ambush: {}, bulwark: {}, pairBluffTurns: 0, botTurns: 0 });
const bump = (o: Record<string, number>, k: string, by = 1) => (o[k] = (o[k] ?? 0) + by);

function play(kinds: string[], brains: Record<string, Brain>, t: Tally) {
  const { game: g } = createGame("SIMS", "P0", VARIANT);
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

  let open: { by: string; lie: number; expect?: string } | null = null;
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
    const lostBefore = g.players.reduce((n, x) => n + x.cards.filter((c) => c.revealed).length, 0);
    // What the responding bots make of a claim, against the truth of it.
    if (ph.type === "respondAction" && ph.challengeAllowed && ph.awaiting.includes(p.id) && kind === "bot") {
      const actor = g.players.find((x) => x.id === ph.act.actorId)!;
      const info = ACTIONS[ph.act.type];
      const role = info.claim!;
      const est = suspicion(g, p, actor, role, trustIn(g, ph.act), info.pair);
      const b = (info.pair ? t.calibPair : t.calib)[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (!backs(actor, role, info.pair)) b[1]++;
      if (info.pair) {
        const e = (t.pairEst[ph.act.type] ??= [0, 0, 0]);
        e[0] += est;
        e[1]++;
        if (!backs(actor, role, true)) e[2]++;
      }
    }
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
    const blockRoles = ph.type === "respondAction" ? blocksFor(g, p) : [];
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
    const lost = g.players.reduce((n, x) => n + x.cards.filter((c) => c.revealed).length, 0) - lostBefore;
    if (lost > 0) {
      const actType = "act" in ph ? ph.act.type : ph.type === "loseInfluence" && ph.next.kind !== "endTurn" ? ph.next.act.type : "coup";
      let first: string;
      if (move.type === "challenge") first = "challenge";
      else if (ph.type === "action") first = move.type === "action" ? move.action : "coup";
      else if (ph.type === "challengeDefense") first = "challenge";
      else if (ph.type === "loseInfluence")
        first = /challenge/.test(ph.reason) ? "challenge" : /Coup/.test(ph.reason) ? "coup" : /ambushed/.test(ph.reason) ? "ambush" : "assassinate";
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
      const { claim, pair } = ACTIONS[move.action];
      open = null;
      if (claim) {
        const lie = backs(p, claim, pair) ? 0 : 1;
        const key = pair ? `${kind} pair ${move.action}` : DETAIL ? `${kind} ${move.action}` : `${kind} action`;
        const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
        c.made[lie]++;
        open = { by: key, lie, expect: expectKey };
        if (pair && lie && kind === "bot") t.pairBluffTurns++;
        if (move.action === "ambush") pending = { kind: "ambush", lie };
      }
    } else if (move.type === "block") {
      const pair = ph.type === "respondAction" && !!pairBlockOf(g, ph.act.type);
      const lie = blockRoles.some((r) => backs(p, r, pair)) ? 0 : 1;
      const last = liveCards(p).length === 1 && ph.type === "respondAction" && ph.act.type === "assassinate" ? " (last card)" : "";
      const key = pair ? `${kind} pair bulwark` : DETAIL && ph.type === "respondAction" ? `${kind} block ${ph.act.type}${last}` : `${kind} block`;
      const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
      c.made[lie]++;
      open = { by: key, lie, expect: expectKey };
      if (pair) pending = { kind: "bulwark", lie };
    } else if (move.type === "challenge" && open) {
      t.claims[open.by].called[open.lie]++;
      if (open.expect) t.expect[open.expect][2]++;
      (t.calls[kind] ??= [0, 0])[open.lie ? 0 : 1]++;
      if (pending) settle(pending.lie ? "challenged, bluff caught" : "challenged, proven");
      open = null;
    }
  }
  closeHit();
  settle("stood");
  t.games++;
  bump(t.wins, kindOf.get((g.phase as { winnerId: string }).winnerId)!);
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");

function report(title: string, t: Tally) {
  console.log(`\n== ${title} ==  ${t.games} games, ${(t.turns / Math.max(1, t.games)).toFixed(1)} turns/game${t.stuck ? `, ${t.stuck} STUCK` : ""}`);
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
if (VARIANT !== "base") console.log(`Variant: ${VARIANT}${SEALS !== undefined && hasSealRule({ variant: VARIANT }) ? `, ${SEALS} Coup seals each` : ""}`);

for (const n of ONLY === "vs" ? [] : [2, 3, 4, 6]) {
  const t = newTally();
  for (let i = 0; i < N; i++) play(Array(n).fill("bot"), brains, t);
  report(`${n} bots`, t);
}
for (const n of ONLY === "self" ? [] : [2, 4]) {
  const t = newTally();
  for (let i = 0; i < N; i++) play(["bot", ...Array(n - 1).fill("old")], brains, t);
  report(`1 new bot vs ${n - 1} old bot${n > 2 ? "s" : ""}`, t);
}
for (const who of ONLY === "self" ? [] : ["honest", "human30", ...(VARIANT === "bounty" ? ["reader30"] : []), "human60"]) {
  for (const n of [2, 4]) {
    const t = newTally();
    for (let i = 0; i < N; i++) play([who, ...Array(n - 1).fill("bot")], brains, t);
    report(`${who} vs ${n - 1} bot${n > 2 ? "s" : ""}`, t);
  }
}
