// Twins: claiming two of the same character for a stronger power (see lib/roles.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, availableActions, blockOptions, canChallenge, createGame, joinGame, type Game, type Player } from "../lib/engine";
import { dossierOf } from "../lib/dossier";
import { PAIR_ACTIONS, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

function setup(n: number): { g: Game; ps: Player[] } {
  const { game: g } = createGame("PAIR", "P0");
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

test("Plunder blocked by a single Corsair; a bluffed block, called, lets it through", () => {
  const { g, ps } = setup(3);
  give(ps[1], "corsair", "magnate");
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "plunder", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "corsair" });
  assert.equal(g.phase.type === "respondBlock" && !!g.phase.block.pair, false);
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

test("Grand Exchange draws 4 and keeps 2", () => {
  const { g, ps } = setup(3);
  give(ps[0], "envoy", "envoy");
  g.deck = ["shade", "corsair", "magnate", "warden", "warden"];
  applyMove(g, ps[0].id, { type: "action", action: "grandExchange" });
  allPass(g);
  assert.equal(g.phase.type, "exchange");
  if (g.phase.type !== "exchange") return;
  assert.deepEqual(g.phase.options, ["envoy", "envoy", "shade", "corsair", "magnate", "warden"]);
  assert.equal(g.phase.keepCount, 2);
  // The drawn cards are only for the exchanger's eyes.
  const seen = viewFor(g, ps[1].id).phase;
  assert.ok(seen.type === "exchange" && !seen.options);
  applyMove(g, ps[0].id, { type: "exchange", keep: [2, 4] });
  assert.deepEqual(ps[0].cards.map((c) => c.role).sort(), ["magnate", "shade"]);
  assert.deepEqual([...g.deck].sort(), ["corsair", "envoy", "envoy", "warden", "warden"]);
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
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  assert.ok(g.phase.type === "respondBlock" && g.phase.block.pair === true);
  assert.ok(g.log.some((e) => e.text === "P1 blocks P0's Coup claiming two Wardens (Bulwark)."));
  assert.deepEqual((g.phase as { awaiting: string[] }).awaiting, [ps[0].id, ps[2].id]);
  allPass(g);
  assert.equal(ps[0].coins, 1);
  assert.equal(live(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("a true Bulwark, challenged by a bystander: the challenger loses and the Coup fails", () => {
  const { g, ps } = setup(3);
  give(ps[1], "warden", "warden");
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "pass" });
  applyMove(g, ps[2].id, { type: "challenge" });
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
