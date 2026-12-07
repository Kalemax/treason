// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim            2000 games per table size
//   npm run sim -- 500     500 games per table size
//   npm run sim -- 300 variant=rose-thorn     every table plays that variant
import { ACTIONS, claimOf, type ActionType, type Role } from "../lib/roles";
import { addBot, applyMove, canTarget, createGame, freeForAll, isAlive, legalTargets, notesOn, type Game, type Move, type Player } from "../lib/engine";
import { chooseMove, claimSuspicion, fallbackMove, holdChance, lieProbability, pendingBots, suspicion, trustInBlock } from "../lib/bots";
import { blockersOf, courtRoles } from "../lib/rules";
import { VARIANTS, type VariantId } from "../lib/variant";
import { rosesAndThorns } from "../lib/variants/roseThorn";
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
      // Only players it may act against (Rose & Thorn's house rule; everyone alive otherwise).
      const foes = legalTargets(g, me, "coup");
      const target = foes[Math.floor(Math.random() * foes.length)];
      if (me.coins >= 7) return { type: "action", action: "coup", targetId: target.id };
      const claims = (rosesAndThorns(g) ? roseClaims(g) : (["tax", "steal", "exchange", "assassinate"] as ActionType[])).filter((a) => me.coins >= ACTIONS[a].cost);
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
    if (ph.type === "respondAction") {
      // Blocks with the real card; bluffs a block as often as it bluffs anything else.
      const opts = ph.awaiting.includes(me.id) && blockersOf(g, ph.act.type).length ? blocksFor(g, me) : [];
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
  const actor = g.players.find((p) => p.id === ph.act.actorId)!;
  // Rose & Thorn: blocking Foreign Aid is aimed at the actor, so the house rule applies.
  if (info.blockers === "anyone") return canTarget(g, me, actor) ? blockersOf(g, ph.act.type) : [];
  if (info.blockers === "target" && ph.act.targetId === me.id) return blockersOf(g, ph.act.type);
  return [];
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

/** `npm run sim -- 300 variant=<id>` plays every table in that variant. */
const VARIANT = process.argv.find((a) => a.startsWith("variant="))?.slice(8) as VariantId | undefined;
if (VARIANT && !VARIANTS[VARIANT]) throw new Error(`unknown variant ${VARIANT}`);
const RT = rosesAndThorns({ variant: VARIANT });

/** `npm run sim -- 800 variant=rose-thorn-confessor price=5` plays with Denounce at another price (for tuning; the rules table is untouched). */
const PRICE = Number(process.argv.find((a) => a.startsWith("price="))?.slice(6));
if (PRICE) (ACTIONS.denounce as { cost: number }).cost = PRICE;

/** `npm run sim -- 2000 detail` splits claims by action. */
const DETAIL = process.argv.includes("detail");
const ONLY = process.argv.find((a) => a.startsWith("only="))?.slice(5);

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
  /** Rose & Thorn: the same for Pilfer (a lie = holds a Magnate) and Denounce, and per-game counts. */
  calibPilfer: [number, number][];
  calibDenounce: [number, number][];
  rt: Record<string, number>;
}

const buckets = () => Array.from({ length: 10 }, () => [0, 0] as [number, number]);
const newTally = (): Tally => ({ games: 0, turns: 0, actions: {}, claims: {}, deaths: {}, wins: {}, seats: {}, stuck: 0, calib: Array.from({ length: 10 }, () => [0, 0] as [number, number]), calibBlock: Array.from({ length: 10 }, () => [0, 0] as [number, number]), calibPilfer: buckets(), calibDenounce: buckets(), rt: {} });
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
    const lostBefore = g.players.reduce((n, x) => n + x.cards.filter((c) => c.revealed).length, 0);
    // What the responding bots make of a claim, against the truth of it.
    if (ph.type === "respondAction" && ph.challengeAllowed && ph.awaiting.includes(p.id) && kind === "bot") {
      const actor = g.players.find((x) => x.id === ph.act.actorId)!;
      const est = claimSuspicion(g, p, ph.act);
      const b = (ph.act.type === "pilfer" ? t.calibPilfer : ph.act.type === "denounce" ? t.calibDenounce : t.calib)[Math.min(9, Math.floor(est * 10))];
      b[0]++;
      if (isLie(actor, ph.act.type)) b[1]++;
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
    const logBefore = g.logSeq;
    if (ph.type === "examine" && move.type === "examine") bump(t.rt, move.swap ? "questionSwap" : "questionLeave");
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
      bump(t.rt, move.action);
      if (ACTIONS[move.action].toAlms) bump(t.rt, "almsIn", ACTIONS[move.action].cost);
      const claim = claimOf(move.action);
      open = null;
      if (claim) {
        const lie = isLie(p, move.action) ? 1 : 0;
        // Rose & Thorn's Pilfer and Denounce are always reported on their own lines.
        const key = DETAIL || move.action === "pilfer" || move.action === "denounce" ? `${kind} ${move.action}` : `${kind} action`;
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
  closeTurn();
  t.games++;
  bump(t.wins, kindOf.get((g.phase as { winnerId: string }).winnerId)!);
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");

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
  const deaths = Object.values(t.deaths).reduce((a, b) => a + b, 0);
  console.log(`  cards lost to: ${Object.entries(t.deaths).map(([k, v]) => `${k} ${pct(v, deaths)}`).join(", ")}`);
  if (t.calib.some((b) => b[0]))
    console.log(`  bots' bluff estimate vs truth: ${t.calib.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
  if (t.calibBlock.some((b) => b[0]))
    console.log(`  ...for blocks of their own action:  ${t.calibBlock.map((b, i) => (b[0] > 20 ? `${i * 10}s:${pct(b[1], b[0])}(${b[0]})` : "")).filter(Boolean).join("  ")}`);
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

const N = Number(process.argv[2]) || 2000;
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
