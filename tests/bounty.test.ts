// The Bounty variant: exposing a bluff pays the challenger, and each seat shows its claims.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, availableActions, bountyText, createGame, joinGame, type Game, type Player } from "../lib/engine";
import { CHALLENGE_BOUNTY, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

function setup(n: number): { g: Game; ps: Player[] } {
  const { game: g } = createGame("BNTY", "P0");
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.players[0].id, { type: "start" });
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b?: Role) {
  p.cards = [{ role: a, revealed: false }];
  if (b) p.cards.push({ role: b, revealed: false });
}

/** One live card: the other is already face up. */
function lastCard(p: Player, live: Role, lost: Role = "envoy") {
  p.cards = [
    { role: lost, revealed: true },
    { role: live, revealed: false },
  ];
}

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

const lastLines = (g: Game, n: number) => g.log.slice(-n).map((e) => e.text);
const total = (g: Game) => g.players.reduce((s, p) => s + p.coins, 0);

test("the bounty is 3 coins", () => {
  assert.equal(CHALLENGE_BOUNTY, 3);
});

test("exposing a bluffed action pays the challenger from the liar's purse", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  give(ps[1], "shade", "corsair");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 2);
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[2].coins, 2, "bystanders are untouched");
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("the Treasury makes up what the liar cannot pay", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 1;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[2].coins, 2 + 3);
  assert.ok(g.log.some((e) => e.text === "P2 collects a bounty of 3 (1 from P0, 2 from the Treasury)."));
});

test("a liar with no coins: the whole bounty comes from the Treasury", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 0;
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from the Treasury (P0 has no coins)."));
});

test("bluffed assassination: the fee is refunded first, then the bounty taken from it", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  assert.equal(ps[0].coins, 0);
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 0, "refunded 3, then paid 3");
  assert.equal(ps[1].coins, 2 + 3);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."), "all of it from the liar, none from the Treasury");
  assert.equal(ps[2].cards.filter((c) => !c.revealed).length, 2);
  // The refund is logged before the bounty, so the purse reads right line by line.
  const texts = g.log.map((e) => e.text);
  assert.ok(texts.indexOf("Assassinate fails and the 3 coins are returned.") < texts.indexOf("P1 collects a bounty of 3 from P0."));
});

test("bluffed assassination with coins to spare: refund, then bounty", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 5 - 3);
  assert.equal(ps[2].coins, 2 + 3);
});

test("a liar exiled by the lost card pays the bounty before their coins go to the Treasury", () => {
  const { g, ps } = setup(3);
  lastCard(ps[0], "warden");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  // One card that can't prove it: revealed automatically.
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 0, "exiled: the rest goes back to the Treasury");
  assert.equal(ps[1].coins, 2 + 3);
  const texts = g.log.map((e) => e.text);
  assert.ok(texts.indexOf("P1 collects a bounty of 3 from P0.") < texts.indexOf("P0 has been exiled."));
});

test("an exiled Shade bluffer still pays out of the refunded fee", () => {
  const { g, ps } = setup(3);
  lastCard(ps[0], "magnate");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("two players: exposing the last card wins the game and still pays the bounty", () => {
  const { g, ps } = setup(2);
  lastCard(ps[0], "corsair");
  ps[0].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[1].id);
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[0].coins, 0);
});

test("a wrong challenge pays nothing: the challenger loses a card, coins as before", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  give(ps[1], "shade", "envoy");
  ps[0].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 5);
  assert.equal(ps[1].coins, 2);
  assert.ok(!g.log.some((e) => /bounty/.test(e.text)));
});

test("the bounty can lift the challenger to 10: they must Coup on their next turn", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[1].coins = 8;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].coins, 11);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.deepEqual(availableActions(g, ps[1]), ["coup"]);
  assert.throws(() => applyMove(g, ps[1].id, { type: "action", action: "income" }));
});

test("exposing a bluffed block pays the actor, then the action goes through", () => {
  const { g, ps } = setup(3);
  give(ps[1], "magnate", "magnate");
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "envoy" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // Bounty 3 out of 4, then the steal takes what is left (1).
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 2 + 3 + 1);
  const texts = lastLines(g, 5);
  assert.deepEqual(texts, [
    "P1 cannot prove the Envoy and loses the challenge.",
    "P0 collects a bounty of 3 from P1.",
    "P1 loses influence: Magnate is revealed.",
    "The block fails.",
    "P0 steals 1 coin from P1.",
  ]);
});

test("a bystander who exposes a bluffed block collects the bounty", () => {
  const { g, ps } = setup(3);
  give(ps[2], "shade", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "foreignAid" });
  applyMove(g, ps[2].id, { type: "block", role: "magnate" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[2].coins, 0);
  assert.equal(ps[0].coins, 2 + 2, "Foreign Aid goes through");
});

test("double danger: a bluffed Warden pays the bounty, then is exiled by the assassination", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].cards.filter((c) => !c.revealed).length, 0);
  assert.equal(ps[0].coins, 0 + 3, "the fee stays spent; the bounty is paid");
  assert.equal(ps[1].coins, 0);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("a desperate Warden on the last card pays from the purse before exile", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  lastCard(ps[1], "corsair");
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[2].id, { type: "challenge" });
  assert.equal(ps[2].coins, 2 + 3);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
  // The target is gone, so the assassination has nothing left to do.
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("coins only ever enter through the Treasury's share", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 2;
  const before = total(g);
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[2].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(total(g), before + 1, "2 from the liar, 1 new from the Treasury");
});

test("bounty log wording", () => {
  assert.equal(bountyText("A", "B", 3, 0), "A collects a bounty of 3 from B.");
  assert.equal(bountyText("A", "B", 2, 1), "A collects a bounty of 3 (2 from B, 1 from the Treasury).");
  assert.equal(bountyText("A", "B", 0, 3), "A collects a bounty of 3 from the Treasury (B has no coins).");
});

// ---------------------------------------------------------------- claims on show

const claimedIn = (g: Game, viewer: Player, subject: Player) => viewFor(g, viewer.id).players.find((p) => p.id === subject.id)!.claimed;

test("each seat shows the claims that stood, with counts, to everyone", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {});
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {}, "not until the claim has stood");
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), { magnate: 2 });
  assert.deepEqual(claimedIn(g, ps[0], ps[0]), { magnate: 2 }, "and to the player themselves");
  // A block that stands counts too.
  applyMove(g, ps[1].id, { type: "action", action: "foreignAid" });
  applyMove(g, ps[0].id, { type: "block", role: "magnate" });
  allPass(g);
  applyMove(g, ps[2].id, { type: "action", action: "steal", targetId: ps[0].id });
  applyMove(g, ps[1].id, { type: "pass" });
  applyMove(g, ps[0].id, { type: "block", role: "corsair" });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), { magnate: 3, corsair: 1 });
  assert.deepEqual(claimedIn(g, ps[1], ps[2]), { corsair: 1 }, "the steal claim stood before the block came in");
});

test("the claimed row clears on exchange, and per character when proven or lost", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  give(ps[1], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), { magnate: 1, corsair: 1 });
  // Proven: the card goes back to the Court, so that line of the row goes.
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "exchange" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), { magnate: 1, corsair: 1 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // Then the exchange itself clears it all.
  assert.equal(g.phase.type, "exchange");
  applyMove(g, ps[0].id, { type: "exchange", keep: [0, 1] });
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), {});
});

test("losing a claimed card face up takes it off the row", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  ps[2].coins = 7;
  applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[0].id });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {});
});

test("the row can show more characters than cards: at least one claim was a lie", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  allPass(g);
  if (g.phase.type === "loseInfluence") applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  const row = claimedIn(g, ps[1], ps[0]);
  assert.deepEqual(Object.keys(row), ["magnate", "shade", "corsair"]);
  const seat = viewFor(g, ps[1].id).players[0];
  assert.ok(Object.keys(row).length > seat.cards.filter((c) => !c.revealed).length);
});

test("the lobby shows no claims", () => {
  const { game: g } = createGame("LOBY", "Host");
  joinGame(g, "A");
  for (const p of viewFor(g, g.players[0].id).players) assert.deepEqual(p.claimed, {});
});
