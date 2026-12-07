// Twins: claiming two of the same character for a stronger power (lib/variants/twins.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addBot,
  applyMove,
  availableActions,
  blockOptions,
  canChallenge,
  createGame,
  isAlive,
  joinGame,
  type Game,
  type Player,
} from "../lib/engine";
import {
  backs,
  chooseMove,
  lieProbability,
  pairProbability,
  pendingBots,
  runBots,
  suspicion,
  trustIn,
} from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { ACTIONS, type Role } from "../lib/roles";
import { actionsInPlay, blockersOf } from "../lib/rules";
import { PAIR_ACTIONS } from "../lib/variants/twins";
import { viewFor } from "../lib/view";
import type { VariantId } from "../lib/variant";

function setup(n: number, variant: VariantId = "twins"): { g: Game; ps: Player[] } {
  const { game: g } = createGame("PAIR", "P0", variant);
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.players[0].id, { type: "start" });
  for (const p of g.players) p.coins = 2;
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b: Role) {
  p.cards = [
    { role: a, revealed: false },
    { role: b, revealed: false },
  ];
}

const live = (p: Player) => p.cards.filter((c) => !c.revealed).length;
const count = (roles: Role[], r: Role) => roles.filter((x) => x === r).length;

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

// ---------------------------------------------------------------- only in Twins

test("the base game has no pair actions and no Bulwark", () => {
  const { g, ps } = setup(3, "base");
  give(ps[0], "magnate", "magnate");
  give(ps[1], "warden", "warden");
  assert.equal(actionsInPlay(g).some((a) => ACTIONS[a].pair), false);
  for (const a of PAIR_ACTIONS) assert.ok(!availableActions(g, ps[0]).includes(a), a);
  assert.ok(!viewFor(g, ps[0].id).you!.actions.some((a) => ACTIONS[a].pair));
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "windfall" }));
  assert.deepEqual(blockersOf(g, "coup"), []);
  // A Coup lands at once: nobody is asked.
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "loseInfluence");
});

test("other variants have no pair actions either", () => {
  for (const variant of ["sharper-shade", "bounty", "sealed-coups"] as VariantId[]) {
    const { g, ps } = setup(3, variant);
    assert.ok(!availableActions(g, ps[0]).some((a) => ACTIONS[a].pair), variant);
  }
});

// ---------------------------------------------------------------- who may claim a pair

test("pair actions are offered only with two face-down cards, Ambush only with 3 coins", () => {
  const { g, ps } = setup(3);
  let acts = availableActions(g, ps[0]);
  for (const a of ["windfall", "plunder", "grandExchange"] as const) assert.ok(acts.includes(a), a);
  assert.ok(!acts.includes("ambush"));
  ps[0].coins = 3;
  assert.ok(availableActions(g, ps[0]).includes("ambush"));
  ps[0].cards[0].revealed = true;
  acts = availableActions(g, ps[0]);
  for (const a of PAIR_ACTIONS) assert.ok(!acts.includes(a), a);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "windfall" }));
  ps[0].coins = 10;
  assert.deepEqual(availableActions(g, ps[0]), ["coup"]);
});

// ---------------------------------------------------------------- Windfall

test("unchallenged Windfall takes 5 and strengthens the read at least as much as Tax", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "windfall" });
  assert.equal(g.phase.type, "respondAction");
  assert.deepEqual(blockOptions(g, ps[1]), []);
  allPass(g);
  assert.equal(ps[0].coins, 7);
  const pairLean = dossierOf(g, ps[0].id).lean.magnate ?? 0;

  const other = setup(3);
  applyMove(other.g, other.ps[0].id, { type: "action", action: "tax" });
  allPass(other.g);
  assert.ok(pairLean >= (dossierOf(other.g, other.ps[0].id).lean.magnate ?? 0));
});

test("challenged true Windfall: both Magnates shown and replaced, challenger loses, 5 coins", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "magnate");
  give(ps[1], "shade", "envoy");
  g.deck = ["warden", "corsair", "shade", "envoy", "warden", "corsair"];
  applyMove(g, ps[0].id, { type: "action", action: "windfall" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.ok(g.log.some((e) => e.text === "P1 challenges P0's two Magnates."));
  assert.equal(g.phase.type, "challengeDefense");
  assert.equal(g.phase.type === "challengeDefense" && g.phase.pair, true);
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  // Both copies went back into the Court and two replacements were drawn.
  assert.equal(g.deck.length, 6);
  assert.equal(count(g.deck, "magnate"), 2 - count(ps[0].cards.map((c) => c.role), "magnate"));
  assert.equal(live(ps[0]), 2);
  assert.equal(g.flash?.role, "magnate");
  assert.equal(g.flash?.count, 2);
  assert.ok(g.log.some((e) => e.text === "P0 reveals two Magnates and wins the challenge."));
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 7);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("challenged Windfall with one Magnate: claimant picks the card to lose, no coins", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "windfall" });
  applyMove(g, ps[2].id, { type: "challenge" });
  // A single Magnate does not prove two: picking it loses it, like any card.
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.deepEqual(
    ps[0].cards.map((c) => [c.role, c.revealed]),
    [
      ["magnate", false],
      ["envoy", true],
    ],
  );
  assert.equal(ps[0].coins, 2);
  assert.equal(g.flash ?? null, null);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.ok(g.log.some((e) => e.text === "P0 cannot prove two Magnates and loses the challenge."));
  // The table learns they lack two Magnates, not that they lack one.
  const d = dossierOf(g, ps[0].id);
  assert.equal(d.caught, 1);
  assert.ok((d.lean.magnate ?? 0) > -1);
  assert.equal(d.noPair?.magnate, true);
});

// ---------------------------------------------------------------- Ambush

test("Ambush cannot be blocked and costs the target a card", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "ambush", targetId: ps[1].id });
  assert.equal(ps[0].coins, 0);
  assert.deepEqual(blockOptions(g, ps[1]), []);
  assert.throws(() => applyMove(g, ps[1].id, { type: "block", role: "warden" }));
  allPass(g);
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[1]), 1);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("bluffed Ambush, called by the target: refund, no hit", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "ambush", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[0]), 1);
  assert.equal(ps[0].coins, 3);
  assert.equal(live(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("true Ambush against a last card: the target's challenge fails and the game ends", () => {
  const { g, ps } = setup(2);
  give(ps[0], "shade", "shade");
  give(ps[1], "warden", "envoy");
  ps[1].cards[0].revealed = true;
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "ambush", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.phase.type === "ended" && g.phase.winnerId, ps[0].id);
});

test("a pair claimant on one card cannot prove it: the challenge resolves at once", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "windfall" });
  // Their hand shrinks before the challenge lands (as if a card were lost along the way).
  ps[0].cards[0].revealed = true;
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(live(ps[0]), 0);
  assert.equal(g.currentPlayerId, ps[1].id);
});

// ---------------------------------------------------------------- Plunder

test("Plunder takes up to 4, and only what the target has", () => {
  const { g, ps } = setup(3);
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "plunder", targetId: ps[1].id });
  assert.deepEqual(blockOptions(g, ps[1]), ["corsair", "envoy"], "the target may block, like a Steal");
  assert.deepEqual(blockOptions(g, ps[2]), []);
  allPass(g);
  assert.equal(ps[0].coins, 6);
  assert.equal(ps[1].coins, 2);
  ps[2].coins = 3;
  applyMove(g, ps[1].id, { type: "action", action: "plunder", targetId: ps[2].id });
  allPass(g);
  assert.equal(ps[1].coins, 5);
  assert.equal(ps[2].coins, 0);
});

test("Plunder is blocked by one Corsair or Envoy (a single claim); a bluffed block, called, lets it through", () => {
  const { g, ps } = setup(3);
  give(ps[1], "corsair", "magnate");
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "plunder", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block" });
  assert.ok(g.phase.type === "respondBlock");
  if (g.phase.type !== "respondBlock") return;
  assert.equal(!!g.phase.block.pair, false);
  assert.deepEqual(g.phase.block.anyOf, ["corsair", "envoy"]);
  allPass(g);
  assert.equal(ps[1].coins, 5);

  const t = setup(3);
  give(t.ps[1], "magnate", "magnate");
  t.ps[1].coins = 5;
  applyMove(t.g, t.ps[0].id, { type: "action", action: "plunder", targetId: t.ps[1].id });
  applyMove(t.g, t.ps[2].id, { type: "pass" });
  applyMove(t.g, t.ps[1].id, { type: "block", role: "envoy" });
  applyMove(t.g, t.ps[0].id, { type: "challenge" });
  applyMove(t.g, t.ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(t.ps[0].coins, 6);
  assert.equal(t.ps[1].coins, 1);
});

test("Plunder on a target who is exiled by their own failed challenge takes nothing", () => {
  const { g, ps } = setup(3);
  give(ps[0], "corsair", "corsair");
  give(ps[1], "warden", "envoy");
  ps[1].cards[0].revealed = true;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "plunder", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[1]), 0);
  assert.equal(ps[0].coins, 2);
  assert.equal(g.currentPlayerId, ps[2].id);
});

// ---------------------------------------------------------------- Grand Exchange

test("Grand Exchange draws 4 from the Court and keeps 2", () => {
  const { g, ps } = setup(3);
  give(ps[0], "envoy", "envoy");
  g.deck = ["shade", "corsair", "magnate", "warden"];
  applyMove(g, ps[0].id, { type: "action", action: "grandExchange" });
  allPass(g);
  assert.equal(g.phase.type, "exchange");
  if (g.phase.type !== "exchange") return;
  const options = g.phase.options;
  assert.deepEqual(options.slice(0, 2), ["envoy", "envoy"]);
  assert.deepEqual(options.slice(2).sort(), ["corsair", "magnate", "shade", "warden"]);
  assert.equal(g.phase.keepCount, 2);
  assert.equal(g.deck.length, 0);
  // The drawn cards are only for the exchanger's eyes.
  const seen = viewFor(g, ps[1].id).phase;
  assert.ok(seen.type === "exchange" && !seen.options);
  applyMove(g, ps[0].id, { type: "exchange", keep: [options.indexOf("magnate"), options.indexOf("shade")] });
  assert.deepEqual(ps[0].cards.map((c) => c.role).sort(), ["magnate", "shade"]);
  assert.deepEqual([...g.deck].sort(), ["corsair", "envoy", "envoy", "warden"]);
});

test("Grand Exchange at a full table draws what the Court has", () => {
  const { g, ps } = setup(6);
  assert.equal(g.deck.length, 3);
  applyMove(g, ps[0].id, { type: "action", action: "grandExchange" });
  allPass(g);
  assert.ok(g.phase.type === "exchange" && g.phase.options.length === 5);
});

// ---------------------------------------------------------------- Bulwark

test("a Coup at a player with two cards asks only them; nobody can challenge it", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(ps[0].coins, 0);
  assert.ok(g.phase.type === "respondAction");
  if (g.phase.type !== "respondAction") return;
  assert.deepEqual(g.phase.awaiting, [ps[1].id]);
  assert.equal(g.phase.challengeAllowed, false);
  assert.equal(canChallenge(g, ps[1]), false);
  assert.equal(canChallenge(g, ps[2]), false);
  assert.deepEqual(blockOptions(g, ps[1]), ["warden"]);
  assert.deepEqual(blockOptions(g, ps[2]), []);
  assert.throws(() => applyMove(g, ps[2].id, { type: "pass" }));
  // Allowing it: the Coup lands.
  applyMove(g, ps[1].id, { type: "pass" });
  assert.equal(g.phase.type, "loseInfluence");
});

test("a Coup at a player on their last card lands at once", () => {
  const { g, ps } = setup(3);
  ps[1].cards[0].revealed = true;
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(live(ps[1]), 0);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("an unchallenged Bulwark stops the Coup; its coins stay spent", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 8;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block" });
  assert.ok(g.phase.type === "respondBlock" && g.phase.block.pair === true && g.phase.block.role === "warden");
  assert.ok(g.log.some((e) => e.text === "P1 blocks P0's Coup claiming two Wardens (Bulwark)."));
  assert.deepEqual((g.phase as { awaiting: string[] }).awaiting, [ps[0].id, ps[2].id]);
  allPass(g);
  assert.equal(ps[0].coins, 1);
  assert.equal(live(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(dossierOf(g, ps[1].id).pairStood?.warden, 1);
});

test("a true Bulwark, challenged by a bystander: the challenger loses and the Coup fails", () => {
  const { g, ps } = setup(3);
  give(ps[1], "warden", "warden");
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "pass" });
  applyMove(g, ps[2].id, { type: "challenge" });
  assert.ok(g.log.some((e) => e.text === "P2 challenges P1's two Wardens."));
  assert.ok(g.phase.type === "challengeDefense" && g.phase.pair === true && !!g.phase.block);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.flash?.count, 2);
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[1]), 2);
  assert.equal(live(ps[2]), 1);
  assert.equal(ps[0].coins, 0);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("a bluffed Bulwark, called: a card for the lie, then the Coup takes the other", () => {
  const { g, ps } = setup(3);
  give(ps[1], "warden", "envoy");
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(live(ps[1]), 0);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("two players: a bluffed Bulwark that is called ends the game", () => {
  const { g, ps } = setup(2);
  give(ps[1], "magnate", "shade");
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.phase.type === "ended" && g.phase.winnerId, ps[0].id);
});

test("two players: a true Bulwark holds, and calling it on a last card loses the game", () => {
  const { g, ps } = setup(2);
  give(ps[1], "warden", "warden");
  ps[0].cards[0].revealed = true;
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.phase.type === "ended" && g.phase.winnerId, ps[1].id);
  assert.equal(live(ps[1]), 2);
});

test("leaving while being asked about Bulwark lets the Coup through without stalling", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "leave" });
  assert.equal(live(ps[1]), 0);
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[2].id);
});

// ---------------------------------------------------------------- bots

function botGame(n: number): Game {
  const { game: g } = createGame("BOTS", "Host", "twins");
  for (let i = 0; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

/** A 3-player Twins game where P0 (to move) and the others are all bots with a neutral temperament. */
function table(): { g: Game; ps: Player[] } {
  const { game: g } = createGame("READ", "P0", "twins");
  addBot(g);
  addBot(g);
  g.lastWinnerId = g.players[0].id;
  applyMove(g, g.hostId, { type: "start" });
  for (const p of g.players) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
  return { g, ps: g.players };
}

test("Twins bot-only games always finish without errors", () => {
  for (let n = 1; n <= 5; n++) {
    for (let game = 0; game < 40; game++) {
      const g = botGame(n);
      let steps = 0;
      while (g.phase.type !== "ended") {
        assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type}`);
        g.botDueAt = 0.5;
        runBots(g, 1);
        assert.ok(++steps < 2000, "game did not finish");
      }
      assert.equal(g.players.filter(isAlive).length, 1);
    }
  }
});

test("the chance of holding a pair is plain card counting, and far below holding one", () => {
  const g = botGame(1);
  const [a, b] = g.players;
  give(a, "envoy", "warden");
  give(b, "shade", "corsair");
  // 13 unknown cards, 3 magnates, claimant holds 2: P(both) = 3/13 * 2/12.
  assert.ok(Math.abs(pairProbability(g, a, b, "magnate") - (3 / 13) * (2 / 12)) < 1e-9);
  assert.ok(pairProbability(g, a, b, "magnate") < (1 - lieProbability(g, a, b, "magnate")) / 5);
  // Holding one myself leaves two unseen; holding two leaves none.
  a.cards[0].role = "magnate";
  assert.ok(Math.abs(pairProbability(g, a, b, "magnate") - (2 / 13) * (1 / 12)) < 1e-9);
  a.cards[1].role = "magnate";
  assert.equal(pairProbability(g, a, b, "magnate"), 0);
  assert.equal(suspicion(g, a, b, "magnate", 3, true), 1);
  // On one card, no pair.
  a.cards[1].role = "warden";
  b.cards[0].revealed = true;
  assert.equal(pairProbability(g, a, b, "magnate"), 0);
});

test("a pair claim is doubted far more than a single claim, less after an exchange", () => {
  const { g, ps } = table();
  give(ps[1], "envoy", "warden");
  give(ps[0], "shade", "corsair");
  const single = suspicion(g, ps[1], ps[0], "magnate", trustIn(g, { type: "tax", actorId: ps[0].id }));
  const pairAct = { type: "windfall" as const, actorId: ps[0].id };
  const pair = suspicion(g, ps[1], ps[0], "magnate", trustIn(g, pairAct), true);
  assert.ok(pair > single + 0.1, `pair ${pair.toFixed(2)} vs single ${single.toFixed(2)}`);
  dossierOf(g, ps[0].id).swapped = true;
  assert.ok(suspicion(g, ps[1], ps[0], "magnate", trustIn(g, pairAct), true) < pair);
});

test("facing a Coup with two real Wardens, a bot (nearly) always claims Bulwark", () => {
  let blocks = 0;
  for (let i = 0; i < 100; i++) {
    const { g, ps } = table();
    give(ps[1], "warden", "warden");
    ps[0].coins = 7;
    applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
    if (JSON.stringify(chooseMove(g, ps[1])) === JSON.stringify({ type: "block", role: "warden" })) blocks++;
  }
  assert.ok(blocks >= 95, `${blocks} of 100`);
});

test("bluffing Bulwark is very rare", () => {
  let bluffs = 0;
  for (let i = 0; i < 300; i++) {
    const { g, ps } = table();
    give(ps[1], "warden", "magnate");
    ps[0].coins = 7;
    applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
    if (chooseMove(g, ps[1]).type === "block") bluffs++;
  }
  assert.ok(bluffs < 15, `${bluffs} of 300`);
});

test("on their last card, the target of an Ambush nearly always calls it", () => {
  let calls = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    give(ps[0], "shade", "shade");
    give(ps[1], "magnate", "envoy");
    ps[1].cards[0].revealed = true;
    ps[0].coins = 3;
    applyMove(g, ps[0].id, { type: "action", action: "ambush", targetId: ps[1].id });
    if (chooseMove(g, ps[1]).type === "challenge") calls++;
  }
  assert.ok(calls > 180, `${calls} of 200`);
});

test("a bot holding a real pair of Magnates usually takes the Windfall", () => {
  let windfalls = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    give(ps[0], "magnate", "magnate");
    const move = chooseMove(g, ps[0]);
    if (move.type === "action" && move.action === "windfall") windfalls++;
  }
  assert.ok(windfalls > 120, `${windfalls} of 200`);
});

test("a bot proves a pair only when it holds both, and gives up its weakest card otherwise", () => {
  const { g, ps } = table();
  give(ps[0], "magnate", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "windfall" });
  applyMove(g, ps[1].id, { type: "challenge" });
  // Showing the lone Magnate would not prove two: it keeps it and loses the Envoy.
  assert.deepEqual(chooseMove(g, ps[0]), { type: "reveal", cardIndex: 1 });
});

test("after an exchange a Twins bot keeps a strong pair over two weak singles", () => {
  let kept = 0;
  for (let i = 0; i < 100; i++) {
    const { g, ps } = table();
    give(ps[0], "envoy", "corsair");
    g.deck = ["magnate", "magnate"];
    applyMove(g, ps[0].id, { type: "action", action: "exchange" });
    applyMove(g, ps[1].id, { type: "pass" });
    applyMove(g, ps[2].id, { type: "pass" });
    const move = chooseMove(g, ps[0]);
    applyMove(g, ps[0].id, move);
    if (backs(ps[0], "magnate", true)) kept++;
  }
  assert.ok(kept > 80, `${kept} of 100`);
});

test("in the base game a bot still keeps different characters after an exchange", () => {
  for (let i = 0; i < 50; i++) {
    const { game: g } = createGame("READ", "P0");
    addBot(g);
    addBot(g);
    g.lastWinnerId = g.players[0].id;
    applyMove(g, g.hostId, { type: "start" });
    const ps = g.players;
    for (const p of ps) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
    give(ps[0], "envoy", "corsair");
    g.deck = ["magnate", "magnate"];
    applyMove(g, ps[0].id, { type: "action", action: "exchange" });
    applyMove(g, ps[1].id, { type: "pass" });
    applyMove(g, ps[2].id, { type: "pass" });
    applyMove(g, ps[0].id, chooseMove(g, ps[0]));
    assert.ok(!backs(ps[0], "magnate", true));
  }
});
