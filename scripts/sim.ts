// Plays thousands of bot-only games and reports how the bots behave: how often they bluff, how
// often a bluff (or the truth) gets called, how players die, and how the current bots fare
// against the old honest bot and against a scripted "human" who bluffs at a fixed rate.
//
//   npm run sim                       2000 games per table size
//   npm run sim -- 500                500 games per table size
//   npm run sim -- 500 variant=twins  every table plays that variant (lib/variant.ts)
//   npm run sim -- 500 only=self | only=vs    run just one part
//   npm run sim -- 500 detail         also split claims by action
//
// The Rival Court (variant=rival-court): each game plays a fresh random court unless
// court=classic | court=rivals is given. `only=courts` instead compares courts: classic, all
// rivals, each single rival and random, so each rival can be set against the classic character
// holding the same seat.
import { ACTIONS, ROLES, type Role } from "../lib/roles";
import { addBot, applyMove, availableActions, blockOptions, createGame, isAlive, validTargets, type Game, type Move, type Player } from "../lib/engine";
import { chooseMove, fallbackMove, pendingBots, suspicion, trustIn, trustInBlock } from "../lib/bots";
import { isVariantId, type VariantId } from "../lib/variant";
import { CLASSIC_COURT, randomCourt, RIVAL_COURT, SEAT_INFO, SEATS } from "../lib/variants/rivalCourt";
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
      const claims = availableActions(g, me).filter(
        (a) => ACTIONS[a].claim && (!ACTIONS[a].needsTarget || validTargets(g, me, a).includes(target)),
      );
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
      const opts = blockOptions(g, me);
      const real = opts.find((r) => hasRole(me, r));
      if (real) return { type: "block", role: real };
      if (opts.length && Math.random() < bluffRate) return { type: "block", role: opts[0] };
      return { type: "pass" };
    }
    if (ph.type === "respondBlock") return { type: "pass" };
    return legacyMove(g, me);
  };
}

const DETAIL = process.argv.includes("detail");
const ONLY = process.argv.find((a) => a.startsWith("only="))?.slice(5);
const VARIANT_ARG = process.argv.find((a) => a.startsWith("variant="))?.slice(8);
if (VARIANT_ARG && !isVariantId(VARIANT_ARG)) throw new Error(`Unknown variant ${VARIANT_ARG}`);
const VARIANT: VariantId = ONLY === "courts" ? "rival-court" : ((VARIANT_ARG as VariantId | undefined) ?? "base");
const COURT_ARG = process.argv.find((a) => a.startsWith("court="))?.slice(6);
/** The Rival Court: the court each game plays (undefined: the random one a new lobby starts with). */
const courtFor = (): Role[] | undefined => (COURT_ARG === "classic" ? CLASSIC_COURT : COURT_ARG === "rivals" ? RIVAL_COURT : undefined);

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
  /** Bots' estimate that a claim is a bluff (in tenths) against how often it was: [claims, lies]. */
  calib: [number, number][];
  calibBlock: [number, number][];
}

const newTally = (): Tally => ({
  games: 0,
  turns: 0,
  actions: {},
  claims: {},
  byAction: {},
  deaths: {},
  wins: {},
  seats: {},
  dealt: {},
  stuck: 0,
  calib: Array.from({ length: 10 }, () => [0, 0] as [number, number]),
  calibBlock: Array.from({ length: 10 }, () => [0, 0] as [number, number]),
});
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
  for (const k of order) bump(t.seats, k);
  const startHands = new Map(g.players.map((p) => [p.id, new Set(p.cards.map((c) => c.role))]));

  let open: { by: string; act: string; lie: number } | null = null;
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
    const lostBefore = g.players.map((x) => x.cards.filter((c) => c.revealed).length);
    const poisonedBefore = new Set(Object.keys(g.poison ?? {}));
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
    const blockRoles = ph.type === "respondAction" ? blockOptions(g, p) : [];
    try {
      applyMove(g, p.id, move);
    } catch {
      move = fallbackMove(g, p);
      applyMove(g, p.id, move);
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
        first = /challenge/.test(ph.reason) ? "challenge" : /poison|antidote/i.test(ph.reason) ? "poison" : /Coup/.test(ph.reason) ? "coup" : "assassinate";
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
        open = { by: key, act: move.action, lie };
        if (kind === "bot") (t.byAction[move.action] ??= { made: [0, 0], called: [0, 0] }).made[lie]++;
      }
    } else if (move.type === "block") {
      const lie = blockRoles.some((r) => hasRole(p, r)) ? 0 : 1;
      const blocked = ph.type === "respondAction" ? ph.act.type : "?";
      const key = DETAIL && ph.type === "respondAction" ? `${kind} block ${blocked}` : `${kind} block`;
      const c = (t.claims[key] ??= { made: [0, 0], called: [0, 0] });
      c.made[lie]++;
      open = { by: key, act: `block ${blocked}`, lie };
      if (kind === "bot") (t.byAction[`block ${blocked}`] ??= { made: [0, 0], called: [0, 0] }).made[lie]++;
    } else if (move.type === "challenge" && open) {
      t.claims[open.by].called[open.lie]++;
      if (t.byAction[open.act]) t.byAction[open.act].called[open.lie]++;
      open = null;
    }
  }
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
  for (const who of ONLY === "self" ? [] : ["honest", "human30", "human60"]) {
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
