import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createGame, idleLobbyPlayers, joinGame, LOBBY_IDLE_MS, type Game, type Player } from "../lib/engine";
import { ACTIONS, type Role } from "../lib/roles";

/** Runs `body` with the spoils switch (SHADE_SPOILS) set as given, then restores it. */
function withSpoils(on: boolean, body: () => void): () => void {
  return () => {
    const was = ACTIONS.assassinate.spoils;
    ACTIONS.assassinate.spoils = on;
    try {
      body();
    } finally {
      ACTIONS.assassinate.spoils = was;
    }
  };
}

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

// Sharper Shade: a Warden block that stands hands the 3 coins back (the base game kept them spent).
test("blocked assassination refunds the fee", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  assert.equal(ps[0].coins, 0);
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  assert.equal(g.phase.type, "respondBlock");
  allPass(g);
  assert.equal(ps[0].coins, 3);
  assert.equal(influenceOf(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.ok(lastLines(g, 2).includes(`${ps[0].name} gets the 3 coins back.`));
});

test("block proven against the Shade's challenge: fee refunded, Shade loses a card", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "warden", "corsair");
  ps[0].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 4);
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(influenceOf(ps[0]), 1);
  assert.equal(influenceOf(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("block proven against a bystander's challenge: fee refunded, bystander loses a card", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "warden", "corsair");
  give(ps[2], "envoy", "envoy");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 3);
  assert.equal(influenceOf(ps[2]), 1);
  assert.equal(influenceOf(ps[1]), 2);
});

test("Shade on their last card who calls a true block is exiled; the refund goes with them", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  ps[0].cards[1].revealed = true;
  give(ps[1], "warden", "corsair");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[0]), 0);
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 2); // the Treasury takes an exiled player's purse; a Shade earns no spoils from it
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("double danger: bluffed Warden loses both influence, fee stays spent, Shade takes the purse (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 }); // can't prove, loses envoy
  // last card auto-revealed by the assassination
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 6);
  assert.ok(lastLines(g, 3).includes(`${ps[0].name} takes 6 coins from ${ps[1].name}'s purse.`));
  assert.equal(g.currentPlayerId, ps[2].id);
}));

test("spoils: assassinating a player's last card takes their coins (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g); // nobody challenges, and the target does not block
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.currentPlayerId, ps[2].id);
}));

test("no spoils while the target survives, or for a Coup (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);

  const two = setup(3);
  two.ps[0].coins = 7;
  two.ps[1].cards[0].revealed = true;
  two.ps[1].coins = 5;
  applyMove(two.g, two.ps[0].id, { type: "action", action: "coup", targetId: two.ps[1].id });
  assert.equal(influenceOf(two.ps[1]), 0);
  assert.equal(two.ps[0].coins, 0);
  assert.equal(two.ps[1].coins, 0);
}));

test("spoils: a last-card target caught bluffing the Warden is exiled by the assassination all the same (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" }); // single card that can't prove: auto-revealed
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 4);
  assert.equal(g.currentPlayerId, ps[2].id);
}));

test("spoils: a last-card target who calls a true Shade and loses is exiled by it all the same (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 2);
  assert.equal(g.currentPlayerId, ps[2].id);
}));

test("a bystander who calls a true Shade and is exiled pays no spoils (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[2], "envoy", "corsair");
  ps[2].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[2].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[2]), 0);
  assert.equal(ps[2].coins, 0);
  assert.equal(ps[0].coins, 0);
  assert.equal(g.phase.type, "respondAction"); // the target may still block
}));

test("Shade caught bluffing: fee refunded, no spoils (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "corsair");
  ps[1].cards[0].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 3);
  assert.equal(ps[1].coins, 5);
  assert.equal(influenceOf(ps[1]), 1);
}));

test("two players: the winning assassination still takes the purse (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(2);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[0].id);
  assert.equal(ps[0].coins, 6);
}));

test("spoils can carry the Shade past the forced-Coup mark; the Coup comes next turn (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 8;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(ps[0].coins, 12);
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "tax" }));
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[2].id });
  assert.equal(ps[0].coins, 5);
}));

test("a loss that leaves the target alive keeps the spoils pending until the last card (spoils on)", withSpoils(true, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "loseInfluence");
  assert.equal((g.phase as { spoilsTo?: string }).spoilsTo, ps[0].id);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[1].coins, 4);
}));

// Refund-only build (the default): an exiled player's coins go to the Treasury, as in the base game.
test("spoils off: assassinating a last card sends the target's coins to the Treasury", withSpoils(false, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
  assert.ok(!g.log.some((e) => /purse/.test(e.text)));
}));

test("spoils off: double danger exiles the target, the fee stays spent and nothing is taken", withSpoils(false, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
}));

test("spoils off: a last-card target who calls a true Shade and loses keeps nothing for the Shade", withSpoils(false, () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 0);
}));

test("spoils off: two players, the winning assassination takes nothing", withSpoils(false, () => {
  const { g, ps } = setup(2);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "ended");
  assert.equal(ps[0].coins, 0);
}));

test("spoils off: a 2-card target choosing a card carries no pending spoils", withSpoils(false, () => {
  const { g, ps } = setup(3);
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "loseInfluence");
  assert.equal((g.phase as { spoilsTo?: string }).spoilsTo, undefined);
}));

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
  assert.deepEqual(g.phase.options, ["magnate", "warden", "shade", "corsair"]);
  applyMove(g, ps[0].id, { type: "exchange", keep: [2, 3] });
  assert.deepEqual(ps[0].cards.map((c) => c.role).sort(), ["corsair", "shade"]);
  assert.deepEqual([...g.deck].sort(), ["envoy", "magnate", "warden"]);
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

function lastLines(g: Game, n: number): string[] {
  return g.log.slice(-n).map((e) => e.text);
}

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
