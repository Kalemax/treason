import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createGame, idleLobbyPlayers, joinGame, LOBBY_IDLE_MS, type Game, type Player } from "../lib/engine";
import type { Role } from "../lib/roles";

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

test("10 coins forces a coup; coup costs 7", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 10;
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "income" }));
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(ps[0].coins, 3);
  assert.equal(g.phase.type, "loseInfluence");
});

test("exchange keeps chosen cards and returns the rest", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  g.deck = ["shade", "corsair", "envoy"];
  applyMove(g, ps[0].id, { type: "action", action: "exchange" });
  allPass(g);
  assert.equal(g.phase.type, "exchange");
  if (g.phase.type !== "exchange") return;
  const options = g.phase.options;
  assert.deepEqual(options.slice(0, 2), ["magnate", "warden"]);
  const drawn = options.slice(2);
  assert.equal(drawn.length, 2);
  for (const r of drawn) assert.ok(["shade", "corsair", "envoy"].includes(r));
  const left = ["shade", "corsair", "envoy"].filter((r) => !(drawn as string[]).includes(r));
  applyMove(g, ps[0].id, { type: "exchange", keep: [2, 3] });
  assert.deepEqual(ps[0].cards.map((c) => c.role).sort(), [...drawn].sort());
  assert.deepEqual([...g.deck].sort(), [...left, "magnate", "warden"].sort());
});

test("exchange draws at random from the whole Court, not from a fixed end", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const { g, ps } = setup(2);
    give(ps[0], "magnate", "warden");
    g.deck = ["shade", "corsair", "envoy", "shade", "corsair", "envoy"];
    applyMove(g, ps[0].id, { type: "action", action: "exchange" });
    allPass(g);
    if (g.phase.type === "exchange") seen.add([...g.phase.options.slice(2)].sort().join(","));
  }
  // Every pair of characters (and every double) turns up.
  assert.equal(seen.size, 6);
});

test("blocking a steal claims Corsair or Envoy at once; either proves it", () => {
  for (const proof of ["corsair", "envoy"] as Role[]) {
    const { g, ps } = setup(3);
    give(ps[1], proof, "magnate");
    give(ps[0], "warden", "warden");
    applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
    applyMove(g, ps[2].id, { type: "pass" });
    applyMove(g, ps[1].id, { type: "block" });
    assert.equal(g.phase.type, "respondBlock");
    if (g.phase.type !== "respondBlock") return;
    assert.deepEqual(g.phase.block.anyOf, ["corsair", "envoy"]);
    assert.match(g.log.at(-1)!.text, /claiming Corsair or Envoy/);
    applyMove(g, ps[0].id, { type: "challenge" });
    assert.equal((g as Game).phase.type, "challengeDefense");
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    // The block was proven: the challenger loses a card and the steal fails.
    assert.equal((g as Game).phase.type, "loseInfluence");
    assert.equal(ps[1].coins, 2);
  }
});

test("a bluffed steal block is caught by either character's absence", () => {
  const { g, ps } = setup(3);
  give(ps[1], "magnate", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].cards[0].revealed, true);
  assert.equal(ps[0].coins, 4);
});

test("leaving mid-game exiles the player and the game carries on", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  // P1 walks out while the table is deciding whether to challenge.
  applyMove(g, ps[1].id, { type: "leave" });
  assert.ok(ps[1].cards.every((c) => c.revealed));
  assert.equal(ps[1].coins, 0);
  assert.equal(g.notice?.text, "P1 left the game.");
  assert.equal(g.phase.type, "respondAction");
  applyMove(g, ps[2].id, { type: "pass" });
  assert.equal(ps[0].coins, 5);
  assert.equal(g.currentPlayerId, ps[2].id, "the leaver's turn is skipped");
});

test("leaving on your own turn passes the turn; last human leaving ends a bot game", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "leave" });
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(g.phase.type, "action");
  assert.notEqual(g.hostId, ps[0].id, "the host role moves on");

  const { game: solo } = createGame("SOLO", "Me");
  applyMove(solo, solo.players[0].id, { type: "addBot" });
  applyMove(solo, solo.players[0].id, { type: "addBot" });
  applyMove(solo, solo.players[0].id, { type: "start" });
  applyMove(solo, solo.players[0].id, { type: "leave" });
  assert.equal(solo.phase.type, "ended");
});

test("leaving while being challenged loses the challenge; leaving as two-player ends the game", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "challengeDefense");
  applyMove(g, ps[0].id, { type: "leave" });
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);

  const two = setup(2);
  applyMove(two.g, two.ps[1].id, { type: "leave" });
  assert.equal(two.g.phase.type, "ended");
  if (two.g.phase.type === "ended") assert.equal(two.g.phase.winnerId, two.ps[0].id);
});

test("the host picks the rules in the lobby", () => {
  const { game: g } = createGame("VARI", "Host", "bounty");
  assert.equal(g.variant, "bounty");
  const guest = joinGame(g, "Guest");
  assert.throws(() => applyMove(g, guest.id, { type: "setVariant", variant: "twins" }));
  applyMove(g, g.hostId, { type: "setVariant", variant: "twins" });
  assert.equal(g.variant, "twins");
  assert.throws(() => applyMove(g, g.hostId, { type: "setVariant", variant: "nope" as never }));
});

test("game ends when one player remains; exiled coins are returned", () => {
  const { g, ps } = setup(2);
  ps[1].cards[0].revealed = true;
  ps[0].coins = 7;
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
