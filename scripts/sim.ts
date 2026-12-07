// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim            2000 games per table size
//   npm run sim -- 500     500 games per table size
//   npm run sim -- 300 variant=twins     every table plays that variant (lib/variant.ts)
import { ACTIONS, type ActionType, type Role } from "../lib/roles";
import { addBot, applyMove, createGame, isAlive, type Game, type Move, type Player } from "../lib/engine";
import { backs, chooseMove, fallbackMove, pendingBots, suspicion, trustIn, trustInBlock } from "../lib/bots";
import { blockersOf, blockScope } from "../lib/rules";
import { isVariantId, type VariantId } from "../lib/variant";
import { pairBlockOf } from "../lib/variants/twins";
import { legacyMove } from "./legacyBot";

type Brain = (g: Game, p: Player) => Move;

const liveCards = (p: Player) => p.cards.filter((c) => !c.revealed);
const hasRole = (p: Player, r: Role) => liveCards(p).some((c) => c.role === r);

/**
 * A stand-in for a person: takes a character action most turns, lying about `bluffRate` of the
 * time, and never challenges. Used to see how bots treat honest and dishonest claims alike.
 */
function probe(bluffRate: number): Brain {
  return (g, me) => {
    const ph = g.phase;
    if (ph.type === "action") {
      const foes = g.players.filter((p) => p.id !== me.id && isAlive(p));
      const target = foes[Math.floor(Math.random() * foes.length)];
      if (me.coins >= 7) return { type: "action", action: "coup", targetId: target.id };
      const claims = (["tax", "steal", "exchange", "assassinate"] as ActionType[]).filter((a) => me.coins >= ACTIONS[a].cost);
      const honest = claims.filter((a) => hasRole(me, ACTIONS[a].claim!));
      const lies = claims.filter((a) => !hasRole(me, ACTIONS[a].claim!));
      const wantLie = Math.random() < bluffRate;
      const pool = wantLie ? lies : honest;
      if (!pool.length) return { type: "action", action: Math.random() < 0.5 ? "income" : "foreignAid" };
      const a = pool[Math.floor(Math.random() * pool.length)];
      return { type: "action", action: a, ...(ACTIONS[a].needsTarget ? { targetId: target.id } : {}) };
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
/** `variant=<id>` plays every table in that variant. */
const VARIANT_ARG = process.argv.find((a) => a.startsWith("variant="))?.slice(8);
if (VARIANT_ARG && !isVariantId(VARIANT_ARG)) throw new Error(`Unknown variant ${VARIANT_ARG}`);
const VARIANT: VariantId = isVariantId(VARIANT_ARG) ? VARIANT_ARG : "base";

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
  /** Bots' estimate that a claim is a bluff (in tenths) against how often it was: [claims, lies]. */
  calib: [number, number][];
  calibBlock: [number, number][];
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
const newTally = (): Tally => ({ games: 0, turns: 0, actions: {}, claims: {}, deaths: {}, wins: {}, seats: {}, stuck: 0, calib: bins(), calibBlock: bins(), calibPair: bins(), pairEst: {}, ambush: {}, bulwark: {}, pairBluffTurns: 0, botTurns: 0 });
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
  for (const k of order) bump(t.seats, k);

  let open: { by: string; lie: number } | null = null;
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
    try {
      applyMove(g, p.id, move);
    } catch {
      move = fallbackMove(g, p);
      applyMove(g, p.id, move);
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
        open = { by: key, lie };
        if (pair && lie && kind === "bot") t.pairBluffTurns++;
        if (move.action === "ambush") pending = { kind: "ambush", lie };
      }
    } else if (move.type === "block") {
      const pair = ph.type === "respondAction" && !!pairBlockOf(g, ph.act.type);
      const lie = blockRoles.some((r) => backs(p, r, pair)) ? 0 : 1;
      const key = pair ? `${kind} pair bulwark` : DETAIL && ph.type === "respondAction" ? `${kind} block ${ph.act.type}` : `${kind} block`;
      const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
      c.made[lie]++;
      open = { by: key, lie };
      if (pair) pending = { kind: "bulwark", lie };
    } else if (move.type === "challenge" && open) {
      t.claims[open.by].called[open.lie]++;
      if (pending) settle(pending.lie ? "challenged, bluff caught" : "challenged, proven");
      open = null;
    }
  }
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
  const deaths = Object.values(t.deaths).reduce((a, b) => a + b, 0);
  console.log(`  cards lost to: ${Object.entries(t.deaths).map(([k, v]) => `${k} ${pct(v, deaths)}`).join(", ")}`);
  if (t.calib.some((b) => b[0]))
    console.log(`  bots' bluff estimate vs truth: ${t.calib.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  if (t.calibBlock.some((b) => b[0]))
    console.log(`  ...for blocks of their own action:  ${t.calibBlock.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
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
if (VARIANT !== "base") console.log(`Variant: ${VARIANT}`);
const brains: Record<string, Brain> = { bot: chooseMove, old: legacyMove, human30: probe(0.3), human60: probe(0.6), honest: probe(0) };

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
for (const who of ONLY === "self" ? [] : ["honest", "human30", "human60"]) {
  for (const n of [2, 4]) {
    const t = newTally();
    for (let i = 0; i < N; i++) play([who, ...Array(n - 1).fill("bot")], brains, t);
    report(`${who} vs ${n - 1} bot${n > 2 ? "s" : ""}`, t);
  }
}
