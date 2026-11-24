import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyMove,
  availableActions,
  createGame,
  idleLobbyPlayers,
  joinGame,
  LOBBY_IDLE_MS,
  type Game,
  type Player,
} from "../lib/engine";
import { SEALS_PER_PLAYER, coupCost, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

function setup(n: number): { g: Game; ps: Player[] } {
  const { game: g } = createGame("TEST", "P0");
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.players[0].id, { type: "start" });
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b: Role) {
  p.cards = [
    { role: a, revealed: false },
    { role: b, revealed: false },
  ];
}

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

test("setup deals 2 cards and 2 coins, 2-player starter gets 1", () => {
  const { g, ps } = setup(3);
  assert.equal(g.deck.length, 15 - 6);
  for (const p of ps) assert.equal(p.coins, 2);
  const two = setup(2);
  assert.equal(two.ps[0].coins, 1);
  assert.equal(two.ps[1].coins, 2);
});

test("income and turn order", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "income" });
  assert.equal(ps[0].coins, 3);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "income" }));
});

test("unchallenged tax succeeds", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  assert.equal(g.phase.type, "respondAction");
  allPass(g);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("challenged true tax: challenger loses, actor swaps card, tax resolves", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  give(ps[1], "shade", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "challengeDefense");
  const deckBefore = g.deck.length;
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.deck.length, deckBefore);
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].cards[0].revealed, true);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("challenged bluffed assassination refunds 3 coins", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  assert.equal(ps[0].coins, 0);
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 3);
  assert.equal(influenceOf(ps[2]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("blocked assassination keeps coins spent", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  assert.equal(g.phase.type, "respondBlock");
  allPass(g);
  assert.equal(ps[0].coins, 0);
  assert.equal(influenceOf(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("double danger: bluffed Warden loses both influence", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 }); // can't prove, loses envoy
  // last card auto-revealed by the assassination
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("failed challenge of assassin by target, then target may still block", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "warden", "corsair");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 }); // loses corsair
  assert.equal(g.phase.type, "respondAction");
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  allPass(g);
  assert.equal(influenceOf(ps[1]), 1);
});

test("steal blocked by bluffed envoy, challenged: steal goes through", () => {
  const { g, ps } = setup(3);
  give(ps[1], "magnate", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "envoy" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 4);
  assert.equal(ps[1].coins, 0);
});

test("steal from a 1-coin player takes 1", () => {
  const { g, ps } = setup(2);
  // P0 is starter with 1 coin; P1 steals from P0 next turn
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  allPass(g);
  assert.equal(ps[0].coins, 3);
  applyMove(g, ps[1].id, { type: "action", action: "steal", targetId: ps[0].id });
  allPass(g);
  assert.equal(ps[1].coins, 2);
});

test("foreign aid can be blocked by anyone claiming Magnate", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "foreignAid" });
  assert.throws(() => applyMove(g, ps[1].id, { type: "challenge" }));
  applyMove(g, ps[2].id, { type: "block", role: "magnate" });
  allPass(g);
  assert.equal(ps[0].coins, 2);
});

// Sealed Coups: this test used to assert a flat price of 7. A Coup now costs 7 with a seal
// (and breaks it) and 10 without; the forced Coup at 10+ is unchanged.
test("10 coins forces a coup; coup costs 7 with a seal, 10 without", () => {
  // With a seal: pays 7, the seal breaks.
  const sealed = setup(3);
  sealed.ps[0].coins = 10;
  sealed.ps[0].seals = 1;
  assert.throws(() => applyMove(sealed.g, sealed.ps[0].id, { type: "action", action: "income" }));
  applyMove(sealed.g, sealed.ps[0].id, { type: "action", action: "coup", targetId: sealed.ps[1].id });
  assert.equal(sealed.ps[0].coins, 3);
  assert.equal(sealed.ps[0].seals, 0);
  assert.equal(sealed.g.phase.type, "loseInfluence");
  assert.match(sealed.g.log.at(-1)!.text, /^P0 breaks their seal, pays 7 and launches a Coup against P1\.$/);

  // Without a seal: the forced Coup costs all 10.
  const open = setup(3);
  open.ps[0].coins = 10;
  open.ps[0].seals = 0;
  assert.deepEqual(availableActions(open.g, open.ps[0]), ["coup"]);
  applyMove(open.g, open.ps[0].id, { type: "action", action: "coup", targetId: open.ps[1].id });
  assert.equal(open.ps[0].coins, 0);
  assert.equal(open.ps[0].seals, 0);
  assert.equal(open.g.phase.type, "loseInfluence");
  assert.match(open.g.log.at(-1)!.text, /^P0 pays 10 and launches a Coup against P1\.$/);
});

test("with 7-9 coins and no seal there is no Coup yet; with a seal there is", () => {
  for (const coins of [7, 8, 9]) {
    const { g, ps } = setup(3);
    ps[0].coins = coins;
    ps[0].seals = 0;
    assert.ok(!availableActions(g, ps[0]).includes("coup"));
    assert.ok(availableActions(g, ps[0]).includes("income"));
    assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id }), /costs you 10/);
    assert.equal(ps[0].coins, coins, "nothing is paid for a refused Coup");
    ps[0].seals = 1;
    assert.ok(availableActions(g, ps[0]).includes("coup"));
  }
});

test("seals are dealt at the start, spent one at a time, and reset on rematch", () => {
  const { g, ps } = setup(2);
  for (const p of ps) assert.equal(p.seals, SEALS_PER_PLAYER);
  // Two seals: two Coups at 7, then the price goes up to 10. P1 gets four cards to absorb them.
  ps[0].seals = 2;
  give(ps[1], "magnate", "envoy");
  ps[1].cards.push({ role: "warden", revealed: false }, { role: "corsair", revealed: false });
  const coupP1 = (coins: number) => {
    ps[0].coins = coins;
    applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  };
  coupP1(7);
  assert.deepEqual([ps[0].seals, ps[0].coins], [1, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  coupP1(7);
  assert.deepEqual([ps[0].seals, ps[0].coins], [0, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  ps[0].coins = 9;
  assert.equal(coupCost(ps[0]), 10);
  assert.ok(!availableActions(g, ps[0]).includes("coup"));
  coupP1(10);
  assert.deepEqual([ps[0].seals, ps[0].coins], [0, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 2 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  // P1's last card goes to the next Coup and the game ends.
  coupP1(10);
  assert.equal(g.phase.type, "ended");
  applyMove(g, ps[0].id, { type: "rematch" });
  applyMove(g, ps[0].id, { type: "start" });
  for (const p of ps) assert.equal(p.seals, SEALS_PER_PLAYER);
});

test("a Coup at an exiled player is refused and spends neither coins nor the seal", () => {
  const { g, ps } = setup(3);
  ps[2].cards.forEach((c) => (c.revealed = true));
  ps[0].coins = 8;
  ps[0].seals = 1;
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[2].id }), /valid target/);
  assert.equal(ps[0].coins, 8);
  assert.equal(ps[0].seals, 1);
});

test("a sealed Coup on the last card in a 2-player game wins it", () => {
  const { g, ps } = setup(2);
  ps[1].cards[0].revealed = true;
  ps[0].coins = 7;
  ps[0].seals = 1;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[0].id);
  assert.equal(ps[0].seals, 0);
});

test("seals are public; an old save without them reads as no seal", () => {
  const { g, ps } = setup(3);
  ps[0].seals = 1;
  delete ps[1].seals;
  const v = viewFor(g, ps[2].id);
  assert.equal(v.players[0].seals, 1);
  assert.equal(v.players[1].seals, 0);
  assert.equal(coupCost(ps[1]), 10);
  // An old save round-trips through JSON without the field and still plays.
  const old = JSON.parse(JSON.stringify(g)) as Game;
  const p0 = old.players[0];
  delete p0.seals;
  p0.coins = 10;
  applyMove(old, p0.id, { type: "action", action: "coup", targetId: old.players[1].id });
  assert.equal(p0.coins, 0);
});

test("exchange keeps chosen cards and returns the rest", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  g.deck = ["shade", "corsair", "envoy"];
  applyMove(g, ps[0].id, { type: "action", action: "exchange" });
  allPass(g);
  assert.equal(g.phase.type, "exchange");
  if (g.phase.type !== "exchange") return;
  assert.deepEqual(g.phase.options, ["magnate", "warden", "shade", "corsair"]);
  applyMove(g, ps[0].id, { type: "exchange", keep: [2, 3] });
  assert.deepEqual(ps[0].cards.map((c) => c.role).sort(), ["corsair", "shade"]);
  assert.deepEqual([...g.deck].sort(), ["envoy", "magnate", "warden"]);
});

test("game ends when one player remains; exiled coins are returned", () => {
  const { g, ps } = setup(2);
  ps[1].cards[0].revealed = true;
  ps[0].coins = 10;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "ended");
  assert.equal(ps[1].coins, 0);
  assert.equal(g.lastWinnerId, ps[0].id);
  applyMove(g, ps[0].id, { type: "rematch" });
  applyMove(g, ps[0].id, { type: "start" });
  assert.equal(g.currentPlayerId, ps[0].id);
});

function influenceOf(p: Player) {
  return p.cards.filter((c) => !c.revealed).length;
}

test("host can kick in the lobby; others can't", () => {
  const { game: g } = createGame("KICK", "Host");
  const a = joinGame(g, "A");
  const b = joinGame(g, "B");
  assert.throws(() => applyMove(g, a.id, { type: "kick", playerId: b.id }));
  applyMove(g, g.hostId, { type: "kick", playerId: b.id });
  assert.deepEqual(g.players.map((p) => p.name), ["Host", "A"]);
});

test("leaving host hands the host role on", () => {
  const { game: g } = createGame("LEAV", "Host");
  const a = joinGame(g, "A");
  applyMove(g, g.hostId, { type: "leave" });
  assert.equal(g.hostId, a.id);
});

test("lobby players who stop polling are flagged idle", () => {
  const { game: g } = createGame("IDLE", "Host");
  const a = joinGame(g, "A");
  const now = Date.now() + LOBBY_IDLE_MS + 5000;
  const host = g.players[0];
  assert.deepEqual(idleLobbyPlayers(g, { [host.token]: now - 1000 }, now), [a.id]);
  assert.deepEqual(idleLobbyPlayers(g, { [host.token]: now, [a.token]: now }, now), []);
});

test("winning a challenge records a public reveal", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.flash?.playerId, ps[0].id);
  assert.equal(g.flash?.role, "magnate");
});
