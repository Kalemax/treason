// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim            2000 games per table size
//   npm run sim -- 500     500 games per table size
//   npm run sim -- 500 variant=sealed-coups   every table plays that variant (lib/variant.ts)
//   npm run sim -- 500 variant=sealed-coups seals=2   Sealed / Costly Coups: deal 2 seals each instead
import { ACTIONS, type ActionType, type Role } from "../lib/roles";
import { addBot, applyMove, availableActions, createGame, isAlive, type Game, type Move, type Player } from "../lib/engine";
import { costOf } from "../lib/rules";
import { isVariantId, type VariantId } from "../lib/variant";
import { hasSealRule, sealsOf } from "../lib/variants/coups";
import { chooseMove, fallbackMove, pendingBots, suspicion, trustIn, trustInBlock } from "../lib/bots";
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
    if (ph.type === "respondAction") {
      // Blocks with the real card; bluffs a block as often as it bluffs anything else.
      const opts = ph.awaiting.includes(me.id) && ACTIONS[ph.act.type].blockedBy.length ? blocksFor(g, me) : [];
      const real = opts.find((r) => hasRole(me, r));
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
  const info = ACTIONS[ph.act.type];
  if (info.blockers === "anyone") return info.blockedBy;
  if (info.blockers === "target" && ph.act.targetId === me.id) return info.blockedBy;
  return [];
}

/** `npm run sim -- 2000 detail` splits claims by action. */
const DETAIL = process.argv.includes("detail");
const ONLY = process.argv.find((a) => a.startsWith("only="))?.slice(5);
const VARIANT_ARG = process.argv.find((a) => a.startsWith("variant="))?.slice(8) ?? "base";
if (!isVariantId(VARIANT_ARG)) throw new Error(`Unknown variant "${VARIANT_ARG}"`);
const VARIANT: VariantId = VARIANT_ARG;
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
}

const newTally = (): Tally => ({ games: 0, turns: 0, actions: {}, claims: {}, deaths: {}, wins: {}, seats: {}, stuck: 0, coups: [0, 0], calib: Array.from({ length: 10 }, () => [0, 0] as [number, number]), calibBlock: Array.from({ length: 10 }, () => [0, 0] as [number, number]) });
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

  let open: { by: string; lie: number } | null = null;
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
    if (ph.type === "action" && move.type === "action" && move.action === "coup") t.coups[sealsOf(p) > 0 ? 0 : 1]++;
    const lostBefore = g.players.reduce((n, x) => n + x.cards.filter((c) => c.revealed).length, 0);
    // What the responding bots make of a claim, against the truth of it.
    if (ph.type === "respondAction" && ph.challengeAllowed && ph.awaiting.includes(p.id) && kind === "bot") {
      const actor = g.players.find((x) => x.id === ph.act.actorId)!;
      const role = ACTIONS[ph.act.type].claim!;
      const est = suspicion(g, p, actor, role, trustIn(g, ph.act));
      const b = t.calib[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (!hasRole(actor, role)) b[1]++;
    }
    if (ph.type === "respondBlock" && ph.act.actorId === p.id && kind === "bot") {
      const blocker = g.players.find((x) => x.id === ph.block.blockerId)!;
      const roles = ph.block.anyOf ?? [ph.block.role];
      const est = suspicion(g, p, blocker, roles, trustInBlock(g, ph.act, blocker));
      const b = t.calibBlock[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (!roles.some((r) => hasRole(blocker, r))) b[1]++;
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
      else if (ph.type === "loseInfluence") first = /challenge/.test(ph.reason) ? "challenge" : /Coup/.test(ph.reason) ? "coup" : "assassinate";
      else first = actType;
      bump(t.deaths, first);
      if (lost > 1) bump(t.deaths, actType, lost - 1);
    }

    if (move.type === "action") {
      t.turns++;
      bump(t.actions, `${kind}:${move.action}`);
      const claim = ACTIONS[move.action].claim;
      open = null;
      if (claim) {
        const lie = hasRole(p, claim) ? 0 : 1;
        const key = DETAIL ? `${kind} ${move.action}` : `${kind} action`;
        const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
        c.made[lie]++;
        open = { by: key, lie };
      }
    } else if (move.type === "block") {
      const lie = blockRoles.some((r) => hasRole(p, r)) ? 0 : 1;
      const key = DETAIL && ph.type === "respondAction" ? `${kind} block ${ph.act.type}` : `${kind} block`;
      const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
      c.made[lie]++;
      open = { by: key, lie };
    } else if (move.type === "challenge" && open) {
      t.claims[open.by].called[open.lie]++;
      open = null;
    }
  }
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
  if (hasSealRule({ variant: VARIANT })) {
    const g1 = Math.max(1, t.games);
    console.log(`  coups/game ${((t.coups[0] + t.coups[1]) / g1).toFixed(2)} (sealed at 7: ${(t.coups[0] / g1).toFixed(2)}, unsealed at 10: ${(t.coups[1] / g1).toFixed(2)})`);
  }
  if (t.calib.some((b) => b[0]))
    console.log(`  bots' bluff estimate vs truth: ${t.calib.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  if (t.calibBlock.some((b) => b[0]))
    console.log(`  ...for blocks of their own action:  ${t.calibBlock.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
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

const N = Number(process.argv[2]) || 2000;
if (VARIANT !== "base") console.log(`Variant: ${VARIANT}${SEALS !== undefined && hasSealRule({ variant: VARIANT }) ? `, ${SEALS} Coup seals each` : ""}`);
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
